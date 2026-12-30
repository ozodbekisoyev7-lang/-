import {
  SHELVES,
  SIM_TODAY_ISO,
  TASHKENT_WAREHOUSE,
} from '../data/initialData';
import type {
  Assumptions,
  Medicine,
  Pharmacy,
  Point,
  RouteTrip,
  Shelf,
  StockStatus,
  Vehicle,
} from '../types/pharma';

export function daysUntilExpiry(expiryIso: string): number {
  const today = new Date(`${SIM_TODAY_ISO}T00:00:00Z`).getTime();
  const exp = new Date(`${expiryIso}T00:00:00Z`).getTime();
  return Math.round((exp - today) / (1000 * 60 * 60 * 24));
}

export function getMedicineStatus(
  med: Medicine,
  nearExpiryDays = 60,
  lowStockThreshold = 20,
): StockStatus {
  const days = daysUntilExpiry(med.expiryDate);
  if (days < 0) return 'expired';
  if (days <= nearExpiryDays) return 'nearExpiry';
  if (med.quantity <= Math.min(med.minStock, lowStockThreshold) || med.quantity <= med.minStock) {
    return 'low';
  }
  return 'ok';
}

/**
 * FEFO (First Expired, First Out) selection:
 * Selects earliest non-expired batch matching the requested medicine code (or name).
 * Returns { batch: null, blockedExpired: true } if only expired stock exists.
 */
export function selectFefoBatch(
  medicines: Medicine[],
  medicineCode: string,
): { batch: Medicine | null; blockedExpired: boolean } {
  const matches = medicines.filter((m) => m.code === medicineCode);
  if (matches.length === 0) {
    return { batch: null, blockedExpired: false };
  }

  const valid = matches
    .filter((m) => daysUntilExpiry(m.expiryDate) >= 0 && m.quantity > 0)
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

  if (valid.length > 0) {
    return { batch: valid[0], blockedExpired: false };
  }

  const hasExpired = matches.some((m) => daysUntilExpiry(m.expiryDate) < 0);
  return { batch: null, blockedExpired: hasExpired };
}

/**
 * Selects optimal warehouse shelf matching medicine temperature requirement and form.
 */
export function pickOptimalShelf(med: Medicine): Shelf {
  const zoneShelves = SHELVES.filter((s) => s.zone === med.storageTemp);
  const exactCurrent = zoneShelves.find((s) => s.id === med.shelfId);
  if (exactCurrent) return exactCurrent;

  const byForm = zoneShelves.find((s) => s.preferredForm === med.form);
  return byForm ?? zoneShelves[0] ?? SHELVES[0];
}

/**
 * Computes clean orthogonal aisle waypoints to keep robots walking cleanly
 * down the warehouse corridors rather than cutting straight through shelves.
 */
export function buildWarehousePath(from: Point, to: Point): Point[] {
  const midX = to.x < 700 ? from.x : 720;
  const corridorY = to.y < 180 ? 154 : to.y < 310 ? 282 : 412;

  const points: Point[] = [];
  if (Math.hypot(from.x - to.x, from.y - to.y) < 18) {
    return [to];
  }

  // Exit vertically onto closest horizontal corridor
  const startCorridorY =
    from.y < 180 ? 154 : from.y < 310 ? 282 : 412;
  if (Math.abs(from.y - startCorridorY) > 12 && from.x < 740) {
    points.push({ x: from.x, y: startCorridorY });
  }

  // If moving between cold room and ambient zone, pass through vertical transfer aisle x=720
  if ((from.x > 700 && to.x <= 700) || (from.x <= 700 && to.x > 700)) {
    points.push({ x: midX, y: startCorridorY });
    points.push({ x: midX, y: corridorY });
  } else if (Math.abs(startCorridorY - corridorY) > 12) {
    // Move through left vertical spine (x=312) to change rows cleanly
    const spineX = from.x < 340 || to.x < 340 ? 312 : 696;
    points.push({ x: spineX, y: startCorridorY });
    points.push({ x: spineX, y: corridorY });
  }

  // Approach destination X along corridor, then final step
  if (Math.abs(to.x - (points.at(-1)?.x ?? from.x)) > 10) {
    points.push({ x: to.x, y: corridorY });
  }
  points.push(to);
  return points;
}

export function formatSimClock(totalSec: number): string {
  const baseHour = 8; // Shift starts 08:00:00
  const s = Math.floor(totalSec) % 60;
  const totalMin = Math.floor(totalSec / 60);
  const m = totalMin % 60;
  const h = (baseHour + Math.floor(totalMin / 60)) % 24;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Haversine distance in km with Tashkent road winding factor (1.28x) */
export function roadDistanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      sinLng *
      sinLng;
  const straightKm = 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return straightKm * 1.28;
}

function tourDistanceKm(
  depot: { lat: number; lng: number },
  stops: Pharmacy[],
): number {
  if (stops.length === 0) return 0;
  let d = roadDistanceKm(depot, stops[0]);
  for (let i = 1; i < stops.length; i++) {
    d += roadDistanceKm(stops[i - 1], stops[i]);
  }
  d += roadDistanceKm(stops[stops.length - 1], depot);
  return d;
}

/**
 * Nearest Neighbor + 2-opt local improvement TSP solver
 * starting and returning to the central Tashkent warehouse.
 */
export function optimizeRouteNN2Opt(
  depot: { lat: number; lng: number },
  stops: Pharmacy[],
): { ordered: Pharmacy[]; distanceKm: number } {
  if (stops.length <= 1) {
    return { ordered: stops, distanceKm: tourDistanceKm(depot, stops) };
  }

  // 1. Nearest Neighbor construction
  const remaining = [...stops];
  const tour: Pharmacy[] = [];
  let current: { lat: number; lng: number } = depot;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const dist = roadDistanceKm(current, remaining[i]);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    const next = remaining.splice(bestIdx, 1)[0];
    tour.push(next);
    current = next;
  }

  // 2. 2-opt improvement pass
  let improved = true;
  let bestDist = tourDistanceKm(depot, tour);
  let guard = 0;
  while (improved && guard < 24) {
    improved = false;
    guard++;
    for (let i = 0; i < tour.length - 1; i++) {
      for (let j = i + 1; j < tour.length; j++) {
        const candidate = [
          ...tour.slice(0, i),
          ...tour.slice(i, j + 1).reverse(),
          ...tour.slice(j + 1),
        ];
        const candDist = tourDistanceKm(depot, candidate);
        if (candDist + 0.01 < bestDist) {
          tour.splice(0, tour.length, ...candidate);
          bestDist = candDist;
          improved = true;
        }
      }
    }
  }

  return { ordered: tour, distanceKm: Number(bestDist.toFixed(1)) };
}

export function recomputeTripEconomics(
  distanceKm: number,
  vehicle: Vehicle,
  assumptions: Assumptions,
): { fuelUsed: number; fuelCostUzs: number } {
  const fuelUsed = Number(
    ((distanceKm * vehicle.fuelPer100Km) / 100).toFixed(2),
  );
  const pricePerUnit =
    vehicle.fuelType === 'diesel'
      ? assumptions.dieselPriceUzs
      : vehicle.fuelType === 'petrol'
        ? assumptions.petrolPriceUzs
        : assumptions.cngPriceUzs;
  const fuelCostUzs = Math.round(fuelUsed * pricePerUnit);
  return { fuelUsed, fuelCostUzs };
}

export function buildOptimizedTrips(
  pharmacies: Pharmacy[],
  vehicles: Vehicle[],
  assumptions: Assumptions,
  depot: { lat: number; lng: number } = TASHKENT_WAREHOUSE,
): RouteTrip[] {
  if (pharmacies.length === 0 || vehicles.length === 0) return [];

  const coldStops = pharmacies.filter((p) => p.requiresCold);
  const ambientStops = pharmacies.filter((p) => !p.requiresCold);

  const refVehicles = vehicles.filter((v) => v.refrigerated);
  const ambientVehicles = vehicles.filter((v) => !v.refrigerated);

  const assignments: Array<{ vehicle: Vehicle; stops: Pharmacy[]; cold: boolean }> = [];

  // Assign cold-chain pharmacies to refrigerated vehicles (round-robin if multiple, fallback to first vehicle if none)
  if (coldStops.length > 0) {
    const pool = refVehicles.length > 0 ? refVehicles : [vehicles[0]];
    const buckets: Pharmacy[][] = pool.map(() => []);
    coldStops.forEach((p, idx) => buckets[idx % pool.length].push(p));
    pool.forEach((vehicle, idx) => {
      if (buckets[idx].length > 0) {
        assignments.push({ vehicle, stops: buckets[idx], cold: true });
      }
    });
  }

  // Assign ambient pharmacies across non-refrigerated vehicles (sorted west->east by longitude)
  if (ambientStops.length > 0) {
    const pool = ambientVehicles.length > 0 ? ambientVehicles : vehicles;
    if (pool.length === 2) {
      const westAmbient = ambientStops.filter((p) => p.lng < depot.lng);
      const eastAmbient = ambientStops.filter((p) => p.lng >= depot.lng);
      if (westAmbient.length > 0) {
        assignments.push({ vehicle: pool[0], stops: westAmbient, cold: false });
      }
      if (eastAmbient.length > 0) {
        assignments.push({ vehicle: pool[1], stops: eastAmbient, cold: false });
      }
    } else {
      const sorted = [...ambientStops].sort((a, b) => a.lng - b.lng);
      const perVehicle = Math.ceil(sorted.length / pool.length);
      pool.forEach((vehicle, idx) => {
        const chunk = sorted.slice(idx * perVehicle, (idx + 1) * perVehicle);
        if (chunk.length > 0) {
          assignments.push({ vehicle, stops: chunk, cold: false });
        }
      });
    }
  }

  return assignments
    .filter((a) => a.stops.length > 0)
    .map((a, idx) => {
      const { ordered, distanceKm } = optimizeRouteNN2Opt(depot, a.stops);
      const loadKg = ordered.reduce((sum, p) => sum + p.demandKg, 0);
      const loadVolumeL = ordered.reduce((sum, p) => sum + p.demandVolumeL, 0);
      const weightPct = (loadKg / Math.max(1, a.vehicle.capacityKg)) * 100;
      const volPct = (loadVolumeL / Math.max(1, a.vehicle.capacityVolumeL)) * 100;
      const fillPercent = Math.min(100, Math.round(Math.max(weightPct, volPct)));

      // Service time ~6 min per pharmacy stop + driving time
      const durationMin = Math.round(
        (distanceKm / Math.max(10, assumptions.avgTruckSpeedKmh)) * 60 +
          ordered.length * 6,
      );
      const { fuelUsed, fuelCostUzs } = recomputeTripEconomics(
        distanceKm,
        a.vehicle,
        assumptions,
      );

      const geometry: Array<[number, number]> = [
        [depot.lat, depot.lng],
        ...ordered.map((p): [number, number] => [p.lat, p.lng]),
        [depot.lat, depot.lng],
      ];

      return {
        id: `TRIP-0${idx + 1}`,
        vehicleId: a.vehicle.id,
        pharmacyIds: ordered.map((p) => p.id),
        distanceKm,
        durationMin,
        fuelUsed,
        fuelCostUzs,
        loadKg,
        loadVolumeL,
        fillPercent,
        requiresCold: a.cold,
        status: 'planned' as const,
        progress: 0,
        geometry,
        routeSource: 'fallback' as const,
      };
    });
}

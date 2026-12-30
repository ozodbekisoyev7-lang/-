import type {
  Assumptions,
  Pharmacy,
  RouteTrip,
  Vehicle,
  WarehouseLocation,
} from '../types/pharma';
import {
  buildOptimizedTrips,
  recomputeTripEconomics,
  roadDistanceKm,
} from './pharmaLogic';

export type RoutingErrorKind = 'offline' | 'osrm' | null;

export interface OsrmOptimizationResult {
  trips: RouteTrip[];
  source: 'osrm' | 'fallback';
  error: RoutingErrorKind;
}

const OSRM_BASE = 'https://router.project-osrm.org';
const REQUEST_TIMEOUT_MS = 9000;

interface CachedTripRoute {
  orderedIds: string[];
  distanceKm: number;
  drivingDurationMin: number;
  geometry: Array<[number, number]>;
}

const routeCache = new Map<string, CachedTripRoute>();

function makeCoordString(points: Array<{ lat: number; lng: number }>): string {
  return points.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(';');
}

function makeCacheKey(
  depot: { lat: number; lng: number },
  stops: Pharmacy[],
): string {
  const stopKey = stops
    .map((s) => `${s.id}@${s.lat.toFixed(5)},${s.lng.toFixed(5)}`)
    .sort()
    .join('|');
  return `${depot.lat.toFixed(5)},${depot.lng.toFixed(5)}=>${stopKey}`;
}

async function fetchJsonWithTimeout(url: string, signal?: AbortSignal): Promise<unknown> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const onParentAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      window.clearTimeout(timeout);
      throw new DOMException('Aborted', 'AbortError');
    }
    signal.addEventListener('abort', onParentAbort, { once: true });
  }
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`OSRM HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    window.clearTimeout(timeout);
    if (signal) signal.removeEventListener('abort', onParentAbort);
  }
}

/**
 * Nearest Neighbor + 2-opt TSP solver operating on an exact road distance matrix
 * returned by OSRM /table API (index 0 = warehouse depot, 1..n = pharmacies).
 */
function solveTspFromMatrix(distMatrixKm: number[][]): number[] {
  const count = distMatrixKm.length - 1; // number of pharmacy stops
  if (count <= 0) return [];
  if (count === 1) return [1];

  const tourCost = (order: number[]): number => {
    let total = distMatrixKm[0][order[0]];
    for (let i = 1; i < order.length; i++) {
      total += distMatrixKm[order[i - 1]][order[i]];
    }
    total += distMatrixKm[order[order.length - 1]][0];
    return total;
  };

  // 1. Nearest Neighbor construction
  const remaining = Array.from({ length: count }, (_, i) => i + 1);
  const tour: number[] = [];
  let current = 0;

  while (remaining.length > 0) {
    let bestPos = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i];
      const d = distMatrixKm[current][candidate];
      if (d < bestDist) {
        bestDist = d;
        bestPos = i;
      }
    }
    const next = remaining.splice(bestPos, 1)[0];
    tour.push(next);
    current = next;
  }

  // 2. 2-opt local improvement (respects directed/asymmetric road distances)
  let improved = true;
  let bestCost = tourCost(tour);
  let guard = 0;
  while (improved && guard < 30) {
    improved = false;
    guard++;
    for (let i = 0; i < tour.length - 1; i++) {
      for (let j = i + 1; j < tour.length; j++) {
        const candidate = [
          ...tour.slice(0, i),
          ...tour.slice(i, j + 1).reverse(),
          ...tour.slice(j + 1),
        ];
        const candCost = tourCost(candidate);
        if (candCost + 0.01 < bestCost) {
          tour.splice(0, tour.length, ...candidate);
          bestCost = candCost;
          improved = true;
        }
      }
    }
  }

  return tour;
}

interface OsrmTableResponse {
  code?: string;
  distances?: Array<Array<number | null>>;
}

interface OsrmRouteResponse {
  code?: string;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry?: {
      type?: string;
      coordinates?: Array<[number, number]>;
    };
  }>;
}

async function computeSingleTripWithOsrm(
  depot: WarehouseLocation,
  stops: Pharmacy[],
  signal?: AbortSignal,
): Promise<CachedTripRoute> {
  const key = makeCacheKey(depot, stops);
  const cached = routeCache.get(key);
  if (cached) return cached;

  let orderedStops = stops;

  // Step 1: Optimize stop order by real road distances via OSRM /table API when 2+ stops exist
  if (stops.length >= 2) {
    const allPoints = [depot, ...stops];
    const tableUrl = `${OSRM_BASE}/table/v1/driving/${makeCoordString(allPoints)}?annotations=distance`;
    const tableData = (await fetchJsonWithTimeout(tableUrl, signal)) as OsrmTableResponse;
    if (tableData.code !== 'Ok' || !Array.isArray(tableData.distances)) {
      throw new Error('OSRM table error');
    }

    const n = allPoints.length;
    const matrixKm: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => {
        if (i === j) return 0;
        const meters = tableData.distances?.[i]?.[j];
        if (typeof meters === 'number' && Number.isFinite(meters)) {
          return meters / 1000;
        }
        return roadDistanceKm(allPoints[i], allPoints[j]);
      }),
    );

    const bestOrder = solveTspFromMatrix(matrixKm);
    orderedStops = bestOrder.map((idx) => stops[idx - 1]);
  }

  // Step 2: Fetch street-following geometry, exact road distance & driving duration
  const loopPoints = [depot, ...orderedStops, depot];
  const routeUrl = `${OSRM_BASE}/route/v1/driving/${makeCoordString(loopPoints)}?overview=full&geometries=geojson&steps=false`;
  const routeData = (await fetchJsonWithTimeout(routeUrl, signal)) as OsrmRouteResponse;

  const firstRoute = routeData.routes?.[0];
  if (
    routeData.code !== 'Ok' ||
    !firstRoute ||
    !firstRoute.geometry?.coordinates ||
    firstRoute.geometry.coordinates.length < 2
  ) {
    throw new Error('OSRM route error');
  }

  // Convert GeoJSON [lng, lat] -> Leaflet [lat, lng]
  const geometry: Array<[number, number]> = firstRoute.geometry.coordinates.map(
    ([lng, lat]) => [lat, lng],
  );
  const distanceKm = Number((firstRoute.distance / 1000).toFixed(1));
  const drivingDurationMin = firstRoute.duration / 60;

  const result: CachedTripRoute = {
    orderedIds: orderedStops.map((s) => s.id),
    distanceKm,
    drivingDurationMin,
    geometry,
  };
  // Cap cache size to avoid unbounded growth
  if (routeCache.size > 60) {
    const firstKey = routeCache.keys().next().value;
    if (firstKey) routeCache.delete(firstKey);
  }
  routeCache.set(key, result);
  return result;
}

/**
 * Optimizes fleet trips using real OSRM road distances & street geometries.
 * Falls back to estimated Haversine routes with an explicit error status if offline or OSRM fails.
 */
export async function optimizeTripsWithOsrm(
  depot: WarehouseLocation,
  pharmacies: Pharmacy[],
  vehicles: Vehicle[],
  assumptions: Assumptions,
  options?: { bypassCache?: boolean; signal?: AbortSignal },
): Promise<OsrmOptimizationResult> {
  if (options?.bypassCache) {
    routeCache.clear();
  }

  const baseTrips = buildOptimizedTrips(pharmacies, vehicles, assumptions, depot);
  if (baseTrips.length === 0) {
    return { trips: [], source: 'osrm', error: null };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      trips: baseTrips.map((tr) => ({ ...tr, routeSource: 'fallback' as const })),
      source: 'fallback',
      error: 'offline',
    };
  }

  const pharmacyMap = new Map(pharmacies.map((p) => [p.id, p]));
  const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));

  let hadError = false;
  const enriched = await Promise.all(
    baseTrips.map(async (trip) => {
      const stops = trip.pharmacyIds
        .map((id) => pharmacyMap.get(id))
        .filter((p): p is Pharmacy => Boolean(p));
      const vehicle = vehicleMap.get(trip.vehicleId);
      if (stops.length === 0 || !vehicle) {
        return { ...trip, routeSource: 'fallback' as const };
      }

      try {
        const osrm = await computeSingleTripWithOsrm(depot, stops, options?.signal);
        // Service time ~6 min per stop + real OSRM driving duration
        const durationMin = Math.round(osrm.drivingDurationMin + stops.length * 6);
        const { fuelUsed, fuelCostUzs } = recomputeTripEconomics(
          osrm.distanceKm,
          vehicle,
          assumptions,
        );
        return {
          ...trip,
          pharmacyIds: osrm.orderedIds,
          distanceKm: osrm.distanceKm,
          durationMin,
          fuelUsed,
          fuelCostUzs,
          geometry: osrm.geometry,
          routeSource: 'osrm' as const,
        };
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') {
          throw err;
        }
        hadError = true;
        return {
          ...trip,
          routeSource: 'fallback' as const,
        };
      }
    }),
  );

  if (hadError) {
    const offlineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
    return {
      trips: enriched,
      source: 'fallback',
      error: offlineNow ? 'offline' : 'osrm',
    };
  }

  return {
    trips: enriched,
    source: 'osrm',
    error: null,
  };
}

/**
 * Interpolates [lat, lng] position and heading angle along a Leaflet polyline
 * using exact arc-length parameterization so truck markers move at steady speed.
 */
export function interpolateLatLngOnRoute(
  coords: Array<[number, number]>,
  progress: number,
): { lat: number; lng: number; headingDeg: number } {
  if (coords.length === 0) {
    return { lat: 41.2995, lng: 69.2401, headingDeg: 0 };
  }
  if (coords.length === 1) {
    return { lat: coords[0][0], lng: coords[0][1], headingDeg: 0 };
  }

  const p = Math.max(0, Math.min(1, progress));
  const segLengths: number[] = [];
  let total = 0;

  // Approximate planar scaling at Tashkent latitude (~41.3° N) for accurate visual arc length
  const lngScale = Math.cos((41.3 * Math.PI) / 180);

  for (let i = 1; i < coords.length; i++) {
    const dLat = coords[i][0] - coords[i - 1][0];
    const dLng = (coords[i][1] - coords[i - 1][1]) * lngScale;
    const len = Math.hypot(dLat, dLng);
    segLengths.push(len);
    total += len;
  }

  if (total <= 0) {
    return { lat: coords[0][0], lng: coords[0][1], headingDeg: 0 };
  }

  let target = total * p;
  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i];
    if (target <= segLen || i === segLengths.length - 1) {
      const ratio = segLen > 0 ? Math.min(1, target / segLen) : 0;
      const lat = coords[i][0] + (coords[i + 1][0] - coords[i][0]) * ratio;
      const lng = coords[i][1] + (coords[i + 1][1] - coords[i][1]) * ratio;
      const dLat = coords[i + 1][0] - coords[i][0];
      const dLng = (coords[i + 1][1] - coords[i][1]) * lngScale;
      // Bearing where 0° = right (east) for horizontal SVG truck orientation
      const headingDeg = (Math.atan2(-dLat, dLng) * 180) / Math.PI;
      return { lat, lng, headingDeg };
    }
    target -= segLen;
  }

  const last = coords[coords.length - 1];
  return { lat: last[0], lng: last[1], headingDeg: 0 };
}

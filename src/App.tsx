import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Building2,
  ClipboardList,
  Pause,
  Pill,
  Play,
  RotateCcw,
  ScanLine,
  ScrollText,
  Store,
  Truck,
  Warehouse,
} from 'lucide-react';
import { AiAssistantDrawer } from './components/AiAssistantDrawer';
import { LogAndStaffView } from './components/LogAndStaffView';
import { MedicinesView } from './components/MedicinesView';
import { OrdersView } from './components/OrdersView';
import { PharmaciesView } from './components/PharmaciesView';
import { GirihBrandMark } from './components/PharmaVisuals';
import { ReportsView } from './components/ReportsView';
import { ScannerView } from './components/ScannerView';
import { SuppliersView } from './components/SuppliersView';
import { TransportView } from './components/TransportView';
import { WarehouseMap } from './components/WarehouseMap';
import {
  DEFAULT_ASSUMPTIONS,
  INITIAL_MEDICINES,
  INITIAL_ORDERS,
  INITIAL_ROBOTS,
  INITIAL_SUPPLIERS,
  LOADING_BAY_POINT,
  PHARMACIES,
  SCANNER_PICKUP_POINT,
  SHELVES,
  TASHKENT_WAREHOUSE,
  VEHICLES,
} from './data/initialData';
import { TRANSLATIONS } from './i18n/translations';
import type {
  Assumptions,
  Lang,
  LogCategory,
  LogEntry,
  Medicine,
  NavSection,
  Pharmacy,
  Robot,
  RouteTrip,
  Supplier,
  Vehicle,
  WarehouseLocation,
  WarehouseOrder,
} from './types/pharma';
import {
  buildOptimizedTrips,
  buildWarehousePath,
  formatSimClock,
  getMedicineStatus,
  pickOptimalShelf,
  recomputeTripEconomics,
  selectFefoBatch,
} from './utils/pharmaLogic';
import {
  optimizeTripsWithOsrm,
  type RoutingErrorKind,
} from './utils/osrmRouting';

const ASSUMPTIONS_STORAGE_KEY = 'medflow-assumptions-v1';
const LANG_STORAGE_KEY = 'medflow-lang-v1';
const MEDICINES_STORAGE_KEY = 'medflow-medicines-v1';
const PHARMACIES_STORAGE_KEY = 'medflow-pharmacies-v1';
const SUPPLIERS_STORAGE_KEY = 'medflow-suppliers-v1';
const VEHICLES_STORAGE_KEY = 'medflow-vehicles-v1';
const WAREHOUSE_STORAGE_KEY = 'medflow-warehouse-v1';
const ORDERS_STORAGE_KEY = 'medflow-orders-v1';
const LOGS_STORAGE_KEY = 'medflow-logs-v1';

function loadJsonArray<T>(key: string, fallback: () => T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as T[];
  } catch {
    // ignore storage errors
  }
  return fallback();
}

function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota / storage errors
  }
}

function loadLang(): Lang {
  try {
    const raw = localStorage.getItem(LANG_STORAGE_KEY);
    if (raw === 'uz' || raw === 'ru' || raw === 'en') return raw;
  } catch {
    // ignore storage errors
  }
  return 'uz';
}

function loadAssumptions(): Assumptions {
  try {
    const raw = localStorage.getItem(ASSUMPTIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_ASSUMPTIONS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_ASSUMPTIONS, ...parsed };
  } catch {
    return DEFAULT_ASSUMPTIONS;
  }
}

function cloneMedicines(): Medicine[] {
  return INITIAL_MEDICINES.map((m) => ({ ...m }));
}

function clonePharmacies(): Pharmacy[] {
  return PHARMACIES.map((p) => ({ ...p }));
}

function loadPharmacies(): Pharmacy[] {
  const saved = loadJsonArray<Pharmacy>(PHARMACIES_STORAGE_KEY, clonePharmacies);
  const seedMap = new Map(PHARMACIES.map((p) => [p.id, p]));
  return saved.map((p) => {
    const seed = seedMap.get(p.id);
    return {
      ...p,
      address: p.address ?? seed?.address,
      phone: p.phone ?? seed?.phone,
      email: p.email ?? seed?.email,
      contactPerson: p.contactPerson ?? seed?.contactPerson,
      workingHours: p.workingHours ?? seed?.workingHours,
    };
  });
}

function cloneSuppliers(): Supplier[] {
  return INITIAL_SUPPLIERS.map((s) => ({
    ...s,
    medicinesSupplied: [...s.medicinesSupplied],
  }));
}

function cloneVehicles(): Vehicle[] {
  return VEHICLES.map((v) => ({ ...v }));
}

function cloneRobots(): Robot[] {
  return INITIAL_ROBOTS.map((r) => ({
    ...r,
    dockPoint: { ...r.dockPoint },
    waypoints: [],
    task: null,
  }));
}

function cloneOrders(): WarehouseOrder[] {
  return INITIAL_ORDERS.map((o) => ({ ...o }));
}

function loadWarehouse(): WarehouseLocation {
  try {
    const raw = localStorage.getItem(WAREHOUSE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WarehouseLocation>;
      if (
        typeof parsed.lat === 'number' &&
        typeof parsed.lng === 'number' &&
        Number.isFinite(parsed.lat) &&
        Number.isFinite(parsed.lng)
      ) {
        return {
          id: parsed.id ?? TASHKENT_WAREHOUSE.id,
          name: parsed.name ?? TASHKENT_WAREHOUSE.name,
          district: parsed.district ?? TASHKENT_WAREHOUSE.district,
          lat: parsed.lat,
          lng: parsed.lng,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    id: TASHKENT_WAREHOUSE.id,
    name: TASHKENT_WAREHOUSE.name,
    district: TASHKENT_WAREHOUSE.district,
    lat: TASHKENT_WAREHOUSE.lat,
    lng: TASHKENT_WAREHOUSE.lng,
  };
}

export default function App() {
  const [lang, setLang] = useState<Lang>(loadLang);
  const t = TRANSLATIONS[lang];

  const [section, setSection] = useState<NavSection>('warehouse');
  const [isRunning, setIsRunning] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 5>(1);
  const [simTimeSec, setSimTimeSec] = useState(0);

  const [assumptions, setAssumptions] = useState<Assumptions>(loadAssumptions);
  const [warehouse, setWarehouse] = useState<WarehouseLocation>(loadWarehouse);
  const [medicines, setMedicines] = useState<Medicine[]>(() =>
    loadJsonArray<Medicine>(MEDICINES_STORAGE_KEY, cloneMedicines),
  );
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>(loadPharmacies);
  const [suppliers, setSuppliers] = useState<Supplier[]>(() =>
    loadJsonArray<Supplier>(SUPPLIERS_STORAGE_KEY, cloneSuppliers),
  );
  const [vehicles, setVehicles] = useState<Vehicle[]>(() =>
    loadJsonArray<Vehicle>(VEHICLES_STORAGE_KEY, cloneVehicles),
  );
  const [robots, setRobots] = useState<Robot[]>(cloneRobots);
  const [orders, setOrders] = useState<WarehouseOrder[]>(() =>
    loadJsonArray<WarehouseOrder>(ORDERS_STORAGE_KEY, cloneOrders),
  );
  const [trips, setTrips] = useState<RouteTrip[]>(() =>
    buildOptimizedTrips(
      loadPharmacies(),
      loadJsonArray<Vehicle>(VEHICLES_STORAGE_KEY, cloneVehicles),
      loadAssumptions(),
      loadWarehouse(),
    ),
  );
  const [routingLoading, setRoutingLoading] = useState(false);
  const [routingError, setRoutingError] = useState<RoutingErrorKind>(null);

  const [logs, setLogs] = useState<LogEntry[]>(() =>
    loadJsonArray<LogEntry>(LOGS_STORAGE_KEY, () => [
      {
        id: 'init-1',
        simTimeSec: 0,
        clockTime: formatSimClock(0),
        category: 'system',
        message: TRANSLATIONS[loadLang()].messages.systemReady,
      },
    ]),
  );

  // Refs for smooth 60fps simulation engine without stale closures
  const scanTimerRef = useRef<number>(0);
  const orderSeqRef = useRef<number>(
    (() => {
      const saved = loadJsonArray<WarehouseOrder>(ORDERS_STORAGE_KEY, cloneOrders);
      let maxNum = 104;
      for (const o of saved) {
        const m = o.id.match(/(\d+)$/);
        if (m) maxNum = Math.max(maxNum, Number(m[1]));
      }
      return maxNum + 1;
    })(),
  );
  const autoSpawnTimerRef = useRef<number>(0);
  const simTimeRef = useRef<number>(0);
  const medicinesRef = useRef<Medicine[]>(medicines);
  const pharmaciesRef = useRef<Pharmacy[]>(pharmacies);
  const suppliersRef = useRef<Supplier[]>(suppliers);
  const vehiclesRef = useRef<Vehicle[]>(vehicles);
  const warehouseRef = useRef<WarehouseLocation>(warehouse);
  const ordersRef = useRef<WarehouseOrder[]>(orders);
  const robotsRef = useRef<Robot[]>(robots);
  const tripsRef = useRef<RouteTrip[]>(trips);
  const assumptionsRef = useRef<Assumptions>(assumptions);
  const langRef = useRef<Lang>(lang);
  const routingAbortRef = useRef<AbortController | null>(null);
  const routingSeqRef = useRef<number>(0);

  useEffect(() => {
    simTimeRef.current = simTimeSec;
  }, [simTimeSec]);

  useEffect(() => {
    medicinesRef.current = medicines;
    saveJson(MEDICINES_STORAGE_KEY, medicines);
  }, [medicines]);

  useEffect(() => {
    pharmaciesRef.current = pharmacies;
    saveJson(PHARMACIES_STORAGE_KEY, pharmacies);
  }, [pharmacies]);

  useEffect(() => {
    suppliersRef.current = suppliers;
    saveJson(SUPPLIERS_STORAGE_KEY, suppliers);
  }, [suppliers]);

  useEffect(() => {
    vehiclesRef.current = vehicles;
    saveJson(VEHICLES_STORAGE_KEY, vehicles);
  }, [vehicles]);

  useEffect(() => {
    warehouseRef.current = warehouse;
    saveJson(WAREHOUSE_STORAGE_KEY, warehouse);
  }, [warehouse]);

  useEffect(() => {
    ordersRef.current = orders;
    saveJson(ORDERS_STORAGE_KEY, orders.slice(0, 200));
  }, [orders]);

  useEffect(() => {
    saveJson(LOGS_STORAGE_KEY, logs.slice(0, 200));
  }, [logs]);

  useEffect(() => {
    robotsRef.current = robots;
  }, [robots]);

  useEffect(() => {
    tripsRef.current = trips;
  }, [trips]);

  useEffect(() => {
    assumptionsRef.current = assumptions;
    saveJson(ASSUMPTIONS_STORAGE_KEY, assumptions);
  }, [assumptions]);

  useEffect(() => {
    langRef.current = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const appendLog = useCallback((category: LogCategory, message: string, sec?: number) => {
    const tSec = sec ?? simTimeRef.current;
    setLogs((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        simTimeSec: tSec,
        clockTime: formatSimClock(tSec),
        category,
        message,
      },
      ...prev.slice(0, 240),
    ]);
  }, []);

  const runOsrmRouting = useCallback(
    async (
      depot: WarehouseLocation,
      phs: Pharmacy[],
      vehs: Vehicle[],
      assump: Assumptions,
      options?: { bypassCache?: boolean; preserveStatus?: boolean; logSuccess?: boolean },
    ) => {
      if (routingAbortRef.current) {
        routingAbortRef.current.abort();
      }
      const controller = new AbortController();
      routingAbortRef.current = controller;
      const seq = ++routingSeqRef.current;

      setRoutingLoading(true);
      setRoutingError(null);

      try {
        const result = await optimizeTripsWithOsrm(depot, phs, vehs, assump, {
          bypassCache: options?.bypassCache,
          signal: controller.signal,
        });
        if (seq !== routingSeqRef.current) return;

        setTrips((currTrips) =>
          result.trips.map((nt) => {
            if (!options?.preserveStatus) return nt;
            const old = currTrips.find((ot) => ot.vehicleId === nt.vehicleId);
            return old ? { ...nt, status: old.status, progress: old.progress } : nt;
          }),
        );
        setRoutingError(result.error);
        if (result.error) {
          appendLog('alert', TRANSLATIONS[langRef.current].messages.osrmFailed);
        } else if (options?.logSuccess) {
          appendLog('transport', TRANSLATIONS[langRef.current].messages.routesOptimized);
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        if (seq !== routingSeqRef.current) return;
        setRoutingError(
          typeof navigator !== 'undefined' && navigator.onLine === false
            ? 'offline'
            : 'osrm',
        );
      } finally {
        if (seq === routingSeqRef.current) {
          setRoutingLoading(false);
        }
      }
    },
    [appendLog],
  );

  // Fetch real OSRM street routes automatically on initial load & when coming back online
  useEffect(() => {
    void runOsrmRouting(
      warehouseRef.current,
      pharmaciesRef.current,
      vehiclesRef.current,
      assumptionsRef.current,
    );
    const onOnline = () => {
      void runOsrmRouting(
        warehouseRef.current,
        pharmaciesRef.current,
        vehiclesRef.current,
        assumptionsRef.current,
        { preserveStatus: true },
      );
    };
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('online', onOnline);
      routingAbortRef.current?.abort();
    };
  }, [runOsrmRouting]);

  // Recalculate trip fuel/costs immediately whenever assumptions change (preserving OSRM geometry & distance)
  const handleUpdateAssumption = useCallback(
    <K extends keyof Assumptions>(key: K, value: number) => {
      setAssumptions((prev) => {
        const next = { ...prev, [key]: value };
        setTrips((currTrips) =>
          currTrips.map((tr) => {
            const veh = vehiclesRef.current.find((v) => v.id === tr.vehicleId);
            if (!veh) return tr;
            const { fuelUsed, fuelCostUzs } = recomputeTripEconomics(
              tr.distanceKm,
              veh,
              next,
            );
            return { ...tr, fuelUsed, fuelCostUzs };
          }),
        );
        return next;
      });
    },
    [],
  );

  const handleResetAssumptions = useCallback(() => {
    setAssumptions(DEFAULT_ASSUMPTIONS);
    setTrips((currTrips) =>
      currTrips.map((tr) => {
        const veh = vehiclesRef.current.find((v) => v.id === tr.vehicleId);
        if (!veh) return tr;
        const { fuelUsed, fuelCostUzs } = recomputeTripEconomics(
          tr.distanceKm,
          veh,
          DEFAULT_ASSUMPTIONS,
        );
        return { ...tr, fuelUsed, fuelCostUzs };
      }),
    );
  }, []);

  const createInboundOrder = useCallback(
    (medCode: string, qty: number): WarehouseOrder | null => {
      const med = medicinesRef.current.find((m) => m.code === medCode);
      if (!med) return null;
      const num = orderSeqRef.current++;
      const shelf = pickOptimalShelf(med);
      const newOrder: WarehouseOrder = {
        id: `ORD-${num}`,
        code: `IN-${num}`,
        type: 'inbound',
        medicineCode: med.code,
        medicineId: med.id,
        medicineName: med.name,
        quantity: Math.max(1, qty),
        status: 'queued',
        targetShelfId: shelf.id,
        selectedBatch: med.batch,
        createdAtSec: simTimeRef.current,
        requiresCold: med.storageTemp === 'cold',
      };
      setOrders((prev) => [newOrder, ...prev]);
      appendLog(
        'inbound',
        `${newOrder.code}: ${TRANSLATIONS[langRef.current].messages.inboundCreated} — ${med.name} (${newOrder.quantity}) → ${shelf.id}`,
      );
      return newOrder;
    },
    [appendLog],
  );

  const createOutboundOrder = useCallback(
    (medCode: string, qty: number, pharmacyId?: string): WarehouseOrder | null => {
      const dict = TRANSLATIONS[langRef.current];
      const fefo = selectFefoBatch(medicinesRef.current, medCode);
      const refMed = medicinesRef.current.find((m) => m.code === medCode);
      if (!refMed) return null;

      const defaultPhId = pharmacyId ?? pharmaciesRef.current[0]?.id;
      const num = orderSeqRef.current++;
      if (!fefo.batch) {
        const blockedOrder: WarehouseOrder = {
          id: `ORD-${num}`,
          code: `OUT-${num}`,
          type: 'outbound',
          medicineCode: refMed.code,
          medicineId: refMed.id,
          medicineName: refMed.name,
          quantity: qty,
          pharmacyId: defaultPhId,
          status: 'blocked',
          selectedBatch: refMed.batch,
          createdAtSec: simTimeRef.current,
          requiresCold: refMed.storageTemp === 'cold',
        };
        setOrders((prev) => [blockedOrder, ...prev]);
        appendLog(
          'alert',
          `${blockedOrder.code}: ${dict.messages.outboundBlocked} — ${refMed.name} (${refMed.expiryDate})`,
        );
        return blockedOrder;
      }

      const newOrder: WarehouseOrder = {
        id: `ORD-${num}`,
        code: `OUT-${num}`,
        type: 'outbound',
        medicineCode: fefo.batch.code,
        medicineId: fefo.batch.id,
        medicineName: fefo.batch.name,
        quantity: Math.max(1, Math.min(qty, fefo.batch.quantity)),
        pharmacyId: defaultPhId,
        status: 'queued',
        selectedBatch: fefo.batch.batch,
        targetShelfId: fefo.batch.shelfId,
        createdAtSec: simTimeRef.current,
        requiresCold: fefo.batch.storageTemp === 'cold',
      };
      setOrders((prev) => [newOrder, ...prev]);
      appendLog(
        'outbound',
        `${newOrder.code}: ${dict.messages.outboundCreated} — ${fefo.batch.name} (${fefo.batch.batch}, ${fefo.batch.shelfId})`,
      );
      return newOrder;
    },
    [appendLog],
  );

  // Verification scanner callback for outbound orders
  const handleVerifyOrder = useCallback(
    (orderId: string, matched: boolean, scannedCode: string) => {
      const dict = TRANSLATIONS[langRef.current];
      const ord = ordersRef.current.find((o) => o.id === orderId);
      if (matched) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? { ...o, verified: true, verifiedAtSec: simTimeRef.current }
              : o,
          ),
        );
        appendLog(
          'outbound',
          `${ord?.code ?? orderId}: ${dict.messages.verifiedOk} (${scannedCode})`,
        );
      } else {
        appendLog(
          'alert',
          `${ord?.code ?? orderId}: ${dict.messages.verifiedFail} — ${scannedCode} ≠ ${ord?.medicineCode ?? ''}`,
        );
      }
    },
    [appendLog],
  );

  // Medicine CRUD handlers
  const handleAddMedicine = useCallback(
    (data: Omit<Medicine, 'id' | 'tempRange'>): Medicine => {
      const newMed: Medicine = {
        ...data,
        id: `MED-${Date.now().toString(36).toUpperCase()}`,
        tempRange: data.storageTemp === 'cold' ? '2–8 °C' : '15–25 °C',
      };
      setMedicines((prev) => [newMed, ...prev]);
      appendLog(
        'system',
        `${TRANSLATIONS[langRef.current].messages.medicineAdded}: ${newMed.code} — ${newMed.name}`,
      );
      return newMed;
    },
    [appendLog],
  );

  const handleUpdateMedicine = useCallback(
    (med: Medicine) => {
      const updated: Medicine = {
        ...med,
        tempRange: med.storageTemp === 'cold' ? '2–8 °C' : '15–25 °C',
      };
      setMedicines((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      appendLog(
        'system',
        `${TRANSLATIONS[langRef.current].messages.medicineUpdated}: ${updated.code} — ${updated.name}`,
      );
    },
    [appendLog],
  );

  const handleDeleteMedicine = useCallback(
    (medId: string) => {
      const existing = medicinesRef.current.find((m) => m.id === medId);
      setMedicines((prev) => prev.filter((m) => m.id !== medId));
      if (existing) {
        appendLog(
          'system',
          `${TRANSLATIONS[langRef.current].messages.medicineDeleted}: ${existing.code} — ${existing.name}`,
        );
      }
    },
    [appendLog],
  );

  const handleUpdateWarehouse = useCallback(
    (wh: WarehouseLocation) => {
      setWarehouse(wh);
      setTrips(buildOptimizedTrips(pharmaciesRef.current, vehiclesRef.current, assumptionsRef.current, wh));
      void runOsrmRouting(wh, pharmaciesRef.current, vehiclesRef.current, assumptionsRef.current, {
        preserveStatus: false,
      });
      appendLog(
        'transport',
        `${TRANSLATIONS[langRef.current].messages.warehouseMoved}: ${wh.lat.toFixed(4)}, ${wh.lng.toFixed(4)}`,
      );
    },
    [appendLog, runOsrmRouting],
  );

  // Pharmacy CRUD handlers
  const handleAddPharmacy = useCallback(
    (data: Omit<Pharmacy, 'id'>) => {
      const newPh: Pharmacy = {
        ...data,
        id: `PH-${Date.now().toString(36).toUpperCase()}`,
      };
      const next = [...pharmaciesRef.current, newPh];
      setPharmacies(next);
      setTrips(buildOptimizedTrips(next, vehiclesRef.current, assumptionsRef.current, warehouseRef.current));
      void runOsrmRouting(warehouseRef.current, next, vehiclesRef.current, assumptionsRef.current);
      appendLog(
        'transport',
        `${TRANSLATIONS[langRef.current].messages.pharmacyAdded}: ${newPh.name}`,
      );
    },
    [appendLog, runOsrmRouting],
  );

  const handleUpdatePharmacy = useCallback(
    (ph: Pharmacy) => {
      const next = pharmaciesRef.current.map((p) => (p.id === ph.id ? ph : p));
      setPharmacies(next);
      setTrips(buildOptimizedTrips(next, vehiclesRef.current, assumptionsRef.current, warehouseRef.current));
      void runOsrmRouting(warehouseRef.current, next, vehiclesRef.current, assumptionsRef.current);
      appendLog(
        'transport',
        `${TRANSLATIONS[langRef.current].messages.pharmacyUpdated}: ${ph.name}`,
      );
    },
    [appendLog, runOsrmRouting],
  );

  const handleDeletePharmacy = useCallback(
    (phId: string) => {
      const existing = pharmaciesRef.current.find((p) => p.id === phId);
      const next = pharmaciesRef.current.filter((p) => p.id !== phId);
      setPharmacies(next);
      setTrips(buildOptimizedTrips(next, vehiclesRef.current, assumptionsRef.current, warehouseRef.current));
      void runOsrmRouting(warehouseRef.current, next, vehiclesRef.current, assumptionsRef.current);
      if (existing) {
        appendLog(
          'transport',
          `${TRANSLATIONS[langRef.current].messages.pharmacyDeleted}: ${existing.name}`,
        );
      }
    },
    [appendLog, runOsrmRouting],
  );

  // Supplier CRUD handlers
  const handleAddSupplier = useCallback(
    (data: Omit<Supplier, 'id'>) => {
      const newSupplier: Supplier = {
        ...data,
        id: `SUP-${Date.now().toString(36).toUpperCase()}`,
      };
      setSuppliers((prev) => [newSupplier, ...prev]);
      appendLog(
        'system',
        `${TRANSLATIONS[langRef.current].messages.supplierAdded}: ${newSupplier.companyName}`,
      );
    },
    [appendLog],
  );

  const handleUpdateSupplier = useCallback(
    (supplier: Supplier) => {
      setSuppliers((prev) =>
        prev.map((s) => (s.id === supplier.id ? supplier : s)),
      );
      appendLog(
        'system',
        `${TRANSLATIONS[langRef.current].messages.supplierUpdated}: ${supplier.companyName}`,
      );
    },
    [appendLog],
  );

  const handleDeleteSupplier = useCallback(
    (supplierId: string) => {
      const existing = suppliersRef.current.find((s) => s.id === supplierId);
      setSuppliers((prev) => prev.filter((s) => s.id !== supplierId));
      if (existing) {
        appendLog(
          'system',
          `${TRANSLATIONS[langRef.current].messages.supplierDeleted}: ${existing.companyName}`,
        );
      }
    },
    [appendLog],
  );

  // Vehicle CRUD handlers
  const handleAddVehicle = useCallback(
    (data: Omit<Vehicle, 'id'>) => {
      const newVeh: Vehicle = {
        ...data,
        id: `VEH-${Date.now().toString(36).toUpperCase()}`,
      };
      const next = [...vehiclesRef.current, newVeh];
      setVehicles(next);
      setTrips(buildOptimizedTrips(pharmaciesRef.current, next, assumptionsRef.current, warehouseRef.current));
      void runOsrmRouting(warehouseRef.current, pharmaciesRef.current, next, assumptionsRef.current);
      appendLog(
        'transport',
        `${TRANSLATIONS[langRef.current].messages.vehicleAdded}: ${newVeh.name} (${newVeh.plate})`,
      );
    },
    [appendLog, runOsrmRouting],
  );

  const handleUpdateVehicle = useCallback(
    (veh: Vehicle) => {
      const next = vehiclesRef.current.map((v) => (v.id === veh.id ? veh : v));
      setVehicles(next);
      setTrips(buildOptimizedTrips(pharmaciesRef.current, next, assumptionsRef.current, warehouseRef.current));
      void runOsrmRouting(warehouseRef.current, pharmaciesRef.current, next, assumptionsRef.current);
      appendLog(
        'transport',
        `${TRANSLATIONS[langRef.current].messages.vehicleUpdated}: ${veh.name}`,
      );
    },
    [appendLog, runOsrmRouting],
  );

  const handleDeleteVehicle = useCallback(
    (vehId: string) => {
      const existing = vehiclesRef.current.find((v) => v.id === vehId);
      const next = vehiclesRef.current.filter((v) => v.id !== vehId);
      setVehicles(next);
      setTrips(buildOptimizedTrips(pharmaciesRef.current, next, assumptionsRef.current, warehouseRef.current));
      void runOsrmRouting(warehouseRef.current, pharmaciesRef.current, next, assumptionsRef.current);
      if (existing) {
        appendLog(
          'transport',
          `${TRANSLATIONS[langRef.current].messages.vehicleDeleted}: ${existing.name}`,
        );
      }
    },
    [appendLog, runOsrmRouting],
  );

  // Main real-time operations loop (robots + conveyor + FEFO auto-dispatch + trucks)
  useEffect(() => {
    if (!isRunning) return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const rawDt = Math.min(0.06, (now - lastTs) / 1000);
      lastTs = now;
      const dt = rawDt * speed;
      const nextSimSec = simTimeRef.current + dt;
      simTimeRef.current = nextSimSec;
      setSimTimeSec(nextSimSec);

      const dict = TRANSLATIONS[langRef.current];
      const curAssump = assumptionsRef.current;

      let nextOrders = [...ordersRef.current];
      let nextMeds = [...medicinesRef.current];
      let nextRobots = robotsRef.current.map((r) => ({
        ...r,
        waypoints: [...r.waypoints],
        task: r.task ? { ...r.task } : null,
      }));
      let ordersChanged = false;
      let medsChanged = false;

      // 1. Periodic background order dispatch so warehouse keeps running smoothly
      autoSpawnTimerRef.current += dt;
      if (autoSpawnTimerRef.current >= 14) {
        autoSpawnTimerRef.current = 0;
        const queuedCount = nextOrders.filter(
          (o) => o.status === 'queued' || o.status === 'scanning',
        ).length;
        if (queuedCount < 3 && nextMeds.length > 0) {
          const validMeds = nextMeds.filter(
            (m) =>
              getMedicineStatus(
                m,
                curAssump.nearExpiryDays,
                curAssump.lowStockThreshold,
              ) !== 'expired',
          );
          if (validMeds.length > 0) {
            const pick = validMeds[Math.floor(Math.random() * validMeds.length)];
            const isInbound = Math.random() < 0.45;
            const num = orderSeqRef.current++;
            const shelf = pickOptimalShelf(pick);
            const phPool = pharmaciesRef.current;
            const autoOrd: WarehouseOrder = {
              id: `ORD-${num}`,
              code: `${isInbound ? 'IN' : 'OUT'}-${num}`,
              type: isInbound ? 'inbound' : 'outbound',
              medicineCode: pick.code,
              medicineId: pick.id,
              medicineName: pick.name,
              quantity: Math.min(isInbound ? 8 : 5, Math.max(1, pick.quantity)),
              pharmacyId:
                isInbound || phPool.length === 0
                  ? undefined
                  : phPool[Math.floor(Math.random() * phPool.length)].id,
              status: 'queued',
              targetShelfId: shelf.id,
              selectedBatch: pick.batch,
              createdAtSec: nextSimSec,
              requiresCold: pick.storageTemp === 'cold',
            };
            nextOrders = [autoOrd, ...nextOrders];
            ordersChanged = true;
            appendLog(
              isInbound ? 'inbound' : 'outbound',
              `${autoOrd.code}: ${pick.name} (${autoOrd.quantity})`,
              nextSimSec,
            );
          }
        }
      }

      // 2. Advance conveyor scanner for inbound orders
      const scanningIdx = nextOrders.findIndex((o) => o.status === 'scanning');
      if (scanningIdx !== -1) {
        scanTimerRef.current += dt;
        if (scanTimerRef.current >= 1.6) {
          scanTimerRef.current = 0;
          const ord = nextOrders[scanningIdx];
          const med = nextMeds.find((m) => m.code === ord.medicineCode);
          if (med) {
            const shelf = pickOptimalShelf(med);
            const idleRobots = nextRobots
              .filter((r) => r.state === 'idle' && r.battery >= 20)
              .sort(
                (a, b) =>
                  Math.hypot(a.x - SCANNER_PICKUP_POINT.x, a.y - SCANNER_PICKUP_POINT.y) -
                  Math.hypot(b.x - SCANNER_PICKUP_POINT.x, b.y - SCANNER_PICKUP_POINT.y),
              );
            if (idleRobots.length > 0) {
              const chosen = idleRobots[0];
              chosen.state = 'busy';
              chosen.task = {
                id: `T-${ord.id}`,
                type: 'inbound',
                orderId: ord.id,
                medicineId: med.id,
                medicineName: med.name,
                quantity: ord.quantity,
                storageTemp: med.storageTemp,
                from: SCANNER_PICKUP_POINT,
                to: shelf.accessPoint,
                shelfId: shelf.id,
                phase: 'toPickup',
                phaseTimer: 0,
              };
              chosen.waypoints = buildWarehousePath(
                { x: chosen.x, y: chosen.y },
                SCANNER_PICKUP_POINT,
              );
              nextOrders[scanningIdx] = {
                ...ord,
                status: 'inProgress',
                assignedRobotId: chosen.id,
                targetShelfId: shelf.id,
                selectedBatch: med.batch,
                startedAtSec: nextSimSec,
              };
              ordersChanged = true;
              appendLog(
                'robot',
                `${chosen.id} ${dict.messages.robotAssignedIn} ${shelf.id} (${med.name})`,
                nextSimSec,
              );
            }
          }
        }
      } else {
        const nextInboundIdx = nextOrders.findIndex(
          (o) => o.type === 'inbound' && o.status === 'queued',
        );
        if (nextInboundIdx !== -1) {
          nextOrders[nextInboundIdx] = {
            ...nextOrders[nextInboundIdx],
            status: 'scanning',
          };
          scanTimerRef.current = 0;
          ordersChanged = true;
        }
      }

      // 3. Dispatch queued outbound FEFO orders directly to nearest idle robot
      for (let i = 0; i < nextOrders.length; i++) {
        const ord = nextOrders[i];
        if (ord.type !== 'outbound' || ord.status !== 'queued') continue;
        const fefo = selectFefoBatch(nextMeds, ord.medicineCode);
        if (!fefo.batch) {
          nextOrders[i] = { ...ord, status: 'blocked' };
          ordersChanged = true;
          appendLog('alert', `${ord.code}: ${dict.messages.outboundBlocked}`, nextSimSec);
          continue;
        }
        const shelf = SHELVES.find((s) => s.id === fefo.batch!.shelfId) ?? SHELVES[0];
        const idleRobots = nextRobots
          .filter((r) => r.state === 'idle' && r.battery >= 20)
          .sort(
            (a, b) =>
              Math.hypot(a.x - shelf.accessPoint.x, a.y - shelf.accessPoint.y) -
              Math.hypot(b.x - shelf.accessPoint.x, b.y - shelf.accessPoint.y),
          );
        if (idleRobots.length === 0) break;

        const chosen = idleRobots[0];
        chosen.state = 'busy';
        chosen.task = {
          id: `T-${ord.id}`,
          type: 'outbound',
          orderId: ord.id,
          medicineId: fefo.batch.id,
          medicineName: fefo.batch.name,
          quantity: Math.min(ord.quantity, fefo.batch.quantity),
          storageTemp: fefo.batch.storageTemp,
          from: shelf.accessPoint,
          to: LOADING_BAY_POINT,
          shelfId: shelf.id,
          phase: 'toPickup',
          phaseTimer: 0,
        };
        chosen.waypoints = buildWarehousePath(
          { x: chosen.x, y: chosen.y },
          shelf.accessPoint,
        );
        nextOrders[i] = {
          ...ord,
          status: 'inProgress',
          assignedRobotId: chosen.id,
          targetShelfId: shelf.id,
          selectedBatch: fefo.batch.batch,
          startedAtSec: nextSimSec,
        };
        ordersChanged = true;
        appendLog(
          'robot',
          `${chosen.id} ${dict.messages.robotAssignedOut} (${fefo.batch.name})`,
          nextSimSec,
        );
      }

      // 4. Move robots smoothly with collision avoidance & battery management
      const robotSpeed = Math.max(40, curAssump.robotSpeedPxPerSec);
      for (const robot of nextRobots) {
        if (robot.state === 'fault') {
          robot.holdingForCollision = false;
          continue;
        }

        if (robot.state === 'charging') {
          robot.holdingForCollision = false;
          const dToDock = Math.hypot(
            robot.x - robot.dockPoint.x,
            robot.y - robot.dockPoint.y,
          );
          if (dToDock > 4) {
            const target = robot.waypoints[0] ?? robot.dockPoint;
            const dx = target.x - robot.x;
            const dy = target.y - robot.y;
            const dist = Math.hypot(dx, dy);
            const move = Math.min(dist, robotSpeed * dt);
            if (dist > 0.5) {
              robot.x += (dx / dist) * move;
              robot.y += (dy / dist) * move;
            }
            if (dist <= 4 && robot.waypoints.length > 0) {
              robot.waypoints.shift();
            }
          } else {
            robot.battery = Math.min(100, robot.battery + dt * 9);
            if (robot.battery >= 95 && !robot.task) {
              robot.state = 'idle';
            }
          }
          continue;
        }

        if (robot.task && (robot.task.phase === 'picking' || robot.task.phase === 'dropping')) {
          robot.holdingForCollision = false;
          robot.task.phaseTimer += dt;
          if (robot.task.phaseTimer >= 1.1) {
            robot.task.phaseTimer = 0;
            if (robot.task.phase === 'picking') {
              robot.task.phase = 'toDrop';
              robot.waypoints = buildWarehousePath(
                { x: robot.x, y: robot.y },
                robot.task.to,
              );
            } else {
              const doneTask = robot.task;
              const ordIdx = nextOrders.findIndex((o) => o.id === doneTask.orderId);
              if (ordIdx !== -1) {
                nextOrders[ordIdx] = {
                  ...nextOrders[ordIdx],
                  status: 'completed',
                  completedAtSec: nextSimSec,
                };
                ordersChanged = true;
              }
              const medIdx = nextMeds.findIndex((m) => m.id === doneTask.medicineId);
              if (medIdx !== -1) {
                const updatedQty =
                  doneTask.type === 'inbound'
                    ? nextMeds[medIdx].quantity + doneTask.quantity
                    : Math.max(0, nextMeds[medIdx].quantity - doneTask.quantity);
                nextMeds[medIdx] = { ...nextMeds[medIdx], quantity: updatedQty };
                medsChanged = true;

                if (
                  doneTask.type === 'outbound' &&
                  updatedQty <= nextMeds[medIdx].minStock
                ) {
                  appendLog(
                    'alert',
                    `${nextMeds[medIdx].name} — ${dict.messages.lowStockWarn} (${updatedQty})`,
                    nextSimSec,
                  );
                }
              }

              appendLog(
                doneTask.type,
                `${robot.id}: ${doneTask.medicineName} ${
                  doneTask.type === 'inbound'
                    ? `${doneTask.shelfId} ${dict.messages.inboundDone}`
                    : dict.messages.outboundDone
                }`,
                nextSimSec,
              );

              robot.tasksCompleted += 1;
              robot.task = null;

              if (robot.battery < 28) {
                robot.state = 'charging';
                robot.waypoints = buildWarehousePath(
                  { x: robot.x, y: robot.y },
                  robot.dockPoint,
                );
                appendLog('robot', `${robot.id}: ${dict.messages.lowBattery}`, nextSimSec);
              } else {
                robot.state = 'idle';
                robot.waypoints = buildWarehousePath(
                  { x: robot.x, y: robot.y },
                  robot.dockPoint,
                );
              }
            }
          }
          continue;
        }

        if (robot.waypoints.length > 0) {
          const target = robot.waypoints[0];
          const dx = target.x - robot.x;
          const dy = target.y - robot.y;
          const dist = Math.hypot(dx, dy);

          if (dist <= 4) {
            robot.x = target.x;
            robot.y = target.y;
            robot.waypoints.shift();
            robot.holdingForCollision = false;

            if (robot.waypoints.length === 0 && robot.task) {
              robot.task.phase =
                robot.task.phase === 'toPickup' ? 'picking' : 'dropping';
              robot.task.phaseTimer = 0;
            }
            continue;
          }

          const stepLen = Math.min(dist, robotSpeed * dt);
          const nextX = robot.x + (dx / dist) * stepLen;
          const nextY = robot.y + (dy / dist) * stepLen;

          let blocked = false;
          for (const other of nextRobots) {
            if (other.id === robot.id || other.state === 'charging') continue;
            const sepNow = Math.hypot(robot.x - other.x, robot.y - other.y);
            const sepNext = Math.hypot(nextX - other.x, nextY - other.y);
            if (sepNext < 36 && sepNext < sepNow && robot.id > other.id) {
              blocked = true;
              break;
            }
          }

          if (blocked) {
            robot.holdingForCollision = true;
          } else {
            robot.holdingForCollision = false;
            robot.x = nextX;
            robot.y = nextY;
            robot.distancePx += stepLen;
            if (robot.state === 'busy') {
              robot.battery = Math.max(8, robot.battery - dt * 1.15);
            }
          }
        } else {
          robot.holdingForCollision = false;
        }
      }

      // 5. Animate en-route Tashkent delivery trucks
      let tripsChanged = false;
      const nextTrips = tripsRef.current.map((trip) => {
        if (trip.status !== 'enRoute') return trip;
        tripsChanged = true;
        const nextProgress = trip.progress + dt * 0.045;
        if (nextProgress >= 1) {
          return { ...trip, progress: 1, status: 'delivered' as const };
        }
        return { ...trip, progress: nextProgress };
      });
      if (tripsChanged) {
        const justFinished =
          nextTrips.every((tr) => tr.status === 'delivered') &&
          tripsRef.current.some((tr) => tr.status === 'enRoute');
        tripsRef.current = nextTrips;
        setTrips(nextTrips);
        if (justFinished) {
          appendLog('transport', dict.messages.tripsCompleted, nextSimSec);
        }
      }

      robotsRef.current = nextRobots;
      setRobots(nextRobots);

      if (ordersChanged) {
        ordersRef.current = nextOrders;
        setOrders(nextOrders);
      }
      if (medsChanged) {
        medicinesRef.current = nextMeds;
        setMedicines(nextMeds);
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isRunning, speed, appendLog]);

  const handleToggleRunning = () => {
    const next = !isRunning;
    setIsRunning(next);
    if (next) {
      // Automatically launch planned delivery trips along Tashkent streets when pressing "Ishni boshlash"
      setTrips((curr) =>
        curr.map((tr) =>
          tr.status === 'planned'
            ? { ...tr, status: 'enRoute', progress: tr.progress > 0 ? tr.progress : 0.005 }
            : tr,
        ),
      );
    }
    appendLog(
      'system',
      next ? t.messages.simStarted : t.messages.simPaused,
    );
  };

  // Reset running process state while preserving user-managed warehouse, medicines, pharmacies & vehicles
  const handleReset = () => {
    setIsRunning(false);
    setSimTimeSec(0);
    simTimeRef.current = 0;
    scanTimerRef.current = 0;
    autoSpawnTimerRef.current = 0;
    setRobots(cloneRobots());
    setTrips((curr) =>
      curr.map((tr) => ({ ...tr, status: 'planned' as const, progress: 0 })),
    );
    appendLog('system', t.messages.simReset, 0);
  };

  const handleToggleRobotFault = (robotId: string) => {
    setRobots((prev) =>
      prev.map((r) => {
        if (r.id !== robotId) return r;
        if (r.state === 'fault') {
          appendLog('robot', `${r.id}: ${t.messages.robotRepaired}`);
          return { ...r, state: 'idle' };
        }
        appendLog('alert', `${r.id}: ${t.messages.robotFault}`);
        if (r.task) {
          const ordId = r.task.orderId;
          setOrders((ords) =>
            ords.map((o) =>
              o.id === ordId
                ? { ...o, status: 'queued', assignedRobotId: undefined }
                : o,
            ),
          );
        }
        return {
          ...r,
          state: 'fault',
          task: null,
          waypoints: [],
          holdingForCollision: false,
        };
      }),
    );
  };

  const handleSendRobotCharge = (robotId: string) => {
    setRobots((prev) =>
      prev.map((r) => {
        if (r.id !== robotId || r.state === 'fault') return r;
        appendLog('robot', `${r.id}: ${t.messages.robotCharging}`);
        return {
          ...r,
          state: 'charging',
          task: null,
          waypoints: buildWarehousePath({ x: r.x, y: r.y }, r.dockPoint),
          holdingForCollision: false,
        };
      }),
    );
  };

  const handleOptimizeRoutes = () => {
    void runOsrmRouting(
      warehouseRef.current,
      pharmaciesRef.current,
      vehiclesRef.current,
      assumptionsRef.current,
      { bypassCache: true, logSuccess: true },
    );
  };

  const handleDispatchTrips = () => {
    setTrips((prev) =>
      prev.map((tr) => ({ ...tr, status: 'enRoute', progress: 0.005 })),
    );
    if (!isRunning) {
      setIsRunning(true);
    }
    appendLog('transport', t.messages.tripsDispatched);
  };

  const alerts = useMemo(() => {
    let expired = 0;
    let nearExpiry = 0;
    let lowStock = 0;
    for (const m of medicines) {
      const s = getMedicineStatus(
        m,
        assumptions.nearExpiryDays,
        assumptions.lowStockThreshold,
      );
      if (s === 'expired') expired++;
      else if (s === 'nearExpiry') nearExpiry++;
      else if (s === 'low') lowStock++;
    }
    return { expired, nearExpiry, lowStock };
  }, [medicines, assumptions.nearExpiryDays, assumptions.lowStockThreshold]);

  const activeScanOrder = orders.find((o) => o.status === 'scanning') ?? null;
  const completedOrdersCount = orders.filter((o) => o.status === 'completed').length;
  const blockedOrdersCount = orders.filter((o) => o.status === 'blocked').length;

  const navItems: Array<{ id: NavSection; label: string; icon: typeof Warehouse }> = [
    { id: 'warehouse', label: t.nav.warehouse, icon: Warehouse },
    { id: 'scanner', label: t.nav.scanner, icon: ScanLine },
    { id: 'medicines', label: t.nav.medicines, icon: Pill },
    { id: 'orders', label: t.nav.orders, icon: ClipboardList },
    { id: 'transport', label: t.nav.transport, icon: Truck },
    { id: 'suppliers', label: t.nav.suppliers, icon: Building2 },
    { id: 'pharmacies', label: t.nav.pharmacies, icon: Store },
    { id: 'reports', label: t.nav.reports, icon: BarChart3 },
    { id: 'log', label: t.nav.log, icon: ScrollText },
  ];

  return (
    <div className="app-shell min-h-screen flex flex-col text-[#10211B]">
      <div className="app-photo-backdrop no-print" aria-hidden="true" />
      {/* Deep Emerald Header with subtle Uzbek Girih pattern */}
      <header className="sticky top-0 z-30 girih-header-bg text-white shadow-sm no-print">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => setSection('warehouse')}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4BE67] rounded-lg pr-1"
          >
            <GirihBrandMark className="w-8 h-8 shrink-0" />
            <span className="text-[17px] font-bold tracking-tight text-[#FAF6EB]">
              {t.brand}
            </span>
          </button>

          {/* Desktop Navigation Tabs */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-3 xl:gap-4.5 text-[12.5px] xl:text-[13.5px] font-medium overflow-x-auto"
          >
            {navItems.map(({ id, label }) => {
              const active = section === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSection(id)}
                  className={`py-2 border-b-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4BE67] rounded-t-sm ${
                    active
                      ? 'border-[#C6922B] text-[#FAF6EB]'
                      : 'border-transparent text-[#C7DDD4] hover:text-white hover:border-[#C6922B]/50'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Language Switcher UZ | RU | EN */}
          <div
            className="flex items-center p-0.5 bg-[#082F23] border border-[#1E5946] rounded-lg shrink-0"
            role="group"
            aria-label="Language"
          >
            {(['uz', 'ru', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-2.5 py-1 text-[12px] font-semibold rounded-md transition-colors cursor-pointer uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4BE67] ${
                  lang === code
                    ? 'bg-[#C6922B] text-[#082F23] shadow-sm'
                    : 'text-[#C7DDD4] hover:text-white'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[2px] w-full girih-band-strip" aria-hidden="true" />

        {/* Mobile / Tablet Scrollable Nav Row */}
        <nav
          aria-label="Mobile"
          className="lg:hidden flex items-center gap-1.5 px-3 py-2 bg-[#093225] overflow-x-auto"
        >
          {navItems.map(({ id, label, icon: Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                className={`px-3 min-h-[38px] rounded-lg text-[12.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#C6922B] text-[#082F23] font-semibold'
                    : 'bg-[#0F4937] text-[#DDEBE5] hover:bg-[#155943]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Control Bar */}
      <div className="app-control-bar border-b border-[#D5E0D9] no-print">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleRunning}
              className={`h-9 px-4 rounded-lg text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B] ${
                isRunning
                  ? 'bg-[#A66A08] text-white hover:bg-[#8C5907]'
                  : 'bg-[#0B3D2E] text-[#FAF6EB] hover:bg-[#082F23]'
              }`}
            >
              {isRunning ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  {t.controls.pause}
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-[#E4BE67]" />
                  {t.controls.start}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="h-9 px-3.5 rounded-lg bg-white border border-[#C9D6CE] text-[#10211B] text-[12.5px] font-medium inline-flex items-center gap-1.5 hover:bg-[#EAF2EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#435A51]" />
              {t.controls.reset}
            </button>

            <div className="flex items-center gap-0.5 p-0.5 bg-[#E6EFE9] border border-[#D5E0D9] rounded-lg ml-0.5">
              {([1, 2, 5] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`px-2.5 h-8 rounded-md text-[12px] font-mono font-semibold cursor-pointer transition-colors ${
                    speed === s
                      ? 'bg-[#0B3D2E] text-[#FAF6EB] shadow-xs'
                      : 'text-[#435A51] hover:text-[#10211B]'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 text-[12.5px] text-[#435A51]">
            <span className="whitespace-nowrap hidden sm:inline">{t.simBadge}</span>
            <span className="hidden sm:inline text-[#C9D6CE]" aria-hidden="true">·</span>
            <span className="font-mono text-[#0B3D2E] font-semibold tabular-nums whitespace-nowrap">
              {t.controls.simClock}: {formatSimClock(simTimeSec)}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 lg:px-6 py-5">
        <div key={section} className="medflow-section-enter">
        {section === 'warehouse' && (
          <WarehouseMap
            t={t}
            robots={robots}
            medicines={medicines}
            orders={orders}
            activeScanOrder={activeScanOrder}
            alerts={alerts}
            vehicles={vehicles}
            assumptions={assumptions}
            isRunning={isRunning}
            onToggleFault={handleToggleRobotFault}
            onSendCharge={handleSendRobotCharge}
            onQuickInbound={() => {
              if (medicines.length === 0) return;
              const pick = medicines[Math.floor(Math.random() * medicines.length)];
              createInboundOrder(pick.code, 10);
              if (!isRunning) setIsRunning(true);
            }}
            onQuickOutbound={() => {
              if (medicines.length === 0) return;
              const valid = medicines.filter(
                (m) =>
                  getMedicineStatus(
                    m,
                    assumptions.nearExpiryDays,
                    assumptions.lowStockThreshold,
                  ) !== 'expired',
              );
              const pick = valid[Math.floor(Math.random() * valid.length)] ?? medicines[0];
              const ph =
                pharmacies.length > 0
                  ? pharmacies[Math.floor(Math.random() * pharmacies.length)]
                  : undefined;
              createOutboundOrder(pick.code, 6, ph?.id);
              if (!isRunning) setIsRunning(true);
            }}
            onOpenTransport={() => setSection('transport')}
          />
        )}

        {section === 'scanner' && (
          <ScannerView
            t={t}
            medicines={medicines}
            pharmacies={pharmacies}
            assumptions={assumptions}
            onCreateInbound={(medCode, qty) => {
              const ord = createInboundOrder(medCode, qty);
              if (ord && !isRunning) setIsRunning(true);
              return ord;
            }}
            onCreateOutbound={(medCode, qty, pharmacyId) => {
              const ord = createOutboundOrder(medCode, qty, pharmacyId);
              if (ord && ord.status !== 'blocked' && !isRunning) setIsRunning(true);
              return ord;
            }}
            onVerifyOrder={handleVerifyOrder}
            onRegisterMedicine={handleAddMedicine}
            onOpenWarehouse={() => setSection('warehouse')}
          />
        )}

        {section === 'medicines' && (
          <MedicinesView
            t={t}
            medicines={medicines}
            assumptions={assumptions}
            onQueueInbound={(med) => {
              createInboundOrder(med.code, 10);
              setSection('warehouse');
              if (!isRunning) setIsRunning(true);
            }}
            onQueueOutbound={(med) => {
              createOutboundOrder(med.code, 5, pharmacies[0]?.id);
              setSection('orders');
              if (!isRunning) setIsRunning(true);
            }}
            onAddMedicine={handleAddMedicine}
            onUpdateMedicine={handleUpdateMedicine}
            onDeleteMedicine={handleDeleteMedicine}
          />
        )}

        {section === 'orders' && (
          <OrdersView
            t={t}
            orders={orders}
            medicines={medicines}
            pharmacies={pharmacies}
            onCreateInbound={(code, qty) => {
              createInboundOrder(code, qty);
              if (!isRunning) setIsRunning(true);
            }}
            onCreateOutbound={(code, qty, phId) => {
              createOutboundOrder(code, qty, phId);
              if (!isRunning) setIsRunning(true);
            }}
          />
        )}

        {section === 'transport' && (
          <TransportView
            t={t}
            warehouse={warehouse}
            pharmacies={pharmacies}
            vehicles={vehicles}
            trips={trips}
            orders={orders}
            routingLoading={routingLoading}
            routingError={routingError}
            onOptimizeRoutes={handleOptimizeRoutes}
            onDispatchTrips={handleDispatchTrips}
            onUpdateWarehouse={handleUpdateWarehouse}
            onAddPharmacy={handleAddPharmacy}
            onUpdatePharmacy={handleUpdatePharmacy}
            onDeletePharmacy={handleDeletePharmacy}
            onAddVehicle={handleAddVehicle}
            onUpdateVehicle={handleUpdateVehicle}
            onDeleteVehicle={handleDeleteVehicle}
          />
        )}

        {section === 'suppliers' && (
          <SuppliersView
            t={t}
            suppliers={suppliers}
            medicines={medicines}
            onAddSupplier={handleAddSupplier}
            onUpdateSupplier={handleUpdateSupplier}
            onDeleteSupplier={handleDeleteSupplier}
          />
        )}

        {section === 'pharmacies' && (
          <PharmaciesView
            t={t}
            warehouse={warehouse}
            pharmacies={pharmacies}
            orders={orders}
            trips={trips}
            vehicles={vehicles}
            onAddPharmacy={handleAddPharmacy}
            onUpdatePharmacy={handleUpdatePharmacy}
            onDeletePharmacy={handleDeletePharmacy}
            onOpenTransport={() => setSection('transport')}
          />
        )}

        {section === 'reports' && (
          <ReportsView
            t={t}
            assumptions={assumptions}
            trips={trips}
            completedOrdersCount={completedOrdersCount}
            blockedExpiredCount={blockedOrdersCount + alerts.expired}
            onUpdateAssumption={handleUpdateAssumption}
            onResetAssumptions={handleResetAssumptions}
          />
        )}

        {section === 'log' && (
          <LogAndStaffView
            t={t}
            logs={logs}
            onClearLogs={() => setLogs([])}
          />
        )}
        </div>
      </main>

      {/* Persistent AI Assistant chat available from every page */}
      <AiAssistantDrawer
        t={t}
        lang={lang}
        section={section}
        simTimeSec={simTimeSec}
        warehouse={warehouse}
        medicines={medicines}
        orders={orders}
        pharmacies={pharmacies}
        suppliers={suppliers}
        vehicles={vehicles}
        trips={trips}
        assumptions={assumptions}
      />
    </div>
  );
}

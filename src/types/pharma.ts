export type Lang = 'uz' | 'ru' | 'en';

export type NavSection =
  | 'warehouse'
  | 'scanner'
  | 'medicines'
  | 'orders'
  | 'transport'
  | 'suppliers'
  | 'pharmacies'
  | 'reports'
  | 'log';

export type MedicineForm = 'tablet' | 'capsule' | 'ampoule' | 'syrup';

export type StorageTemp = 'cold' | 'ambient'; // cold: 2–8 °C, ambient: 15–25 °C

export type StockStatus = 'ok' | 'low' | 'nearExpiry' | 'expired';

export interface Medicine {
  id: string;
  code: string;
  name: string;
  form: MedicineForm;
  batch: string;
  expiryDate: string; // YYYY-MM-DD
  storageTemp: StorageTemp;
  tempRange: string; // '2–8 °C' | '15–25 °C'
  quantity: number;
  minStock: number;
  boxWeightKg: number;
  boxVolumeL: number;
  shelfId: string;
  ageRestriction: string; // Sample / illustrative
  pregnancyWarning: string; // Sample / illustrative
}

export interface Point {
  x: number;
  y: number;
}

export interface Shelf {
  id: string;
  label: string;
  zone: 'ambient' | 'cold';
  preferredForm?: MedicineForm;
  x: number;
  y: number;
  w: number;
  h: number;
  accessPoint: Point; // safe aisle coordinate for robot stop
  capacity: number;
}

export type RobotState = 'idle' | 'busy' | 'charging' | 'fault';

export interface RobotTask {
  id: string;
  type: 'inbound' | 'outbound';
  orderId: string;
  medicineId: string;
  medicineName: string;
  quantity: number;
  storageTemp: StorageTemp;
  from: Point;
  to: Point;
  shelfId: string;
  phase: 'toPickup' | 'picking' | 'toDrop' | 'dropping';
  phaseTimer: number;
}

export interface Robot {
  id: string;
  name: string;
  x: number;
  y: number;
  dockId: string;
  dockPoint: Point;
  state: RobotState;
  battery: number; // 0..100
  task: RobotTask | null;
  waypoints: Point[];
  holdingForCollision: boolean;
  tasksCompleted: number;
  distancePx: number;
}

export type OrderType = 'inbound' | 'outbound';

export type OrderStatus =
  | 'queued'
  | 'scanning'
  | 'assigned'
  | 'inProgress'
  | 'completed'
  | 'blocked';

export interface WarehouseOrder {
  id: string;
  code: string;
  type: OrderType;
  medicineCode: string;
  medicineId?: string;
  medicineName: string;
  quantity: number;
  pharmacyId?: string;
  status: OrderStatus;
  assignedRobotId?: string;
  targetShelfId?: string;
  selectedBatch?: string;
  noteKey?: string;
  createdAtSec: number;
  startedAtSec?: number;
  completedAtSec?: number;
  requiresCold: boolean;
  verified?: boolean;
  verifiedAtSec?: number;
}

export interface Pharmacy {
  id: string;
  name: string;
  district: string;
  x: number; // schematic SVG coordinate (0..960)
  y: number; // schematic SVG coordinate (0..560)
  lat: number;
  lng: number;
  demandKg: number;
  demandVolumeL: number;
  requiresCold: boolean;
  address?: string;
  phone?: string;
  email?: string;
  contactPerson?: string;
  workingHours?: string;
}

export interface Supplier {
  id: string;
  companyName: string;
  phone: string;
  email: string;
  address: string;
  contactPerson: string;
  medicinesSupplied: string[];
  lastDeliveryDate: string; // YYYY-MM-DD
}

export type FuelType = 'diesel' | 'petrol' | 'cng';

export interface Vehicle {
  id: string;
  plate: string;
  name: string;
  refrigerated: boolean;
  capacityKg: number;
  capacityVolumeL: number;
  fuelType: FuelType;
  fuelPer100Km: number; // L or m³ per 100 km
}

export interface WarehouseLocation {
  id: string;
  name: string;
  district: string;
  lat: number;
  lng: number;
}

export interface RouteTrip {
  id: string;
  vehicleId: string;
  pharmacyIds: string[]; // optimized visit sequence
  distanceKm: number;
  durationMin: number;
  fuelUsed: number;
  fuelCostUzs: number;
  loadKg: number;
  loadVolumeL: number;
  fillPercent: number;
  requiresCold: boolean;
  status: 'planned' | 'enRoute' | 'delivered';
  progress: number; // 0..1 along route for animation
  geometry?: Array<[number, number]>; // [lat, lng] polyline along real streets
  routeSource?: 'osrm' | 'fallback';
}

export type LogCategory =
  | 'inbound'
  | 'outbound'
  | 'robot'
  | 'transport'
  | 'alert'
  | 'system';

export interface LogEntry {
  id: string;
  simTimeSec: number;
  clockTime: string;
  category: LogCategory;
  message: string;
}

export interface StaffMember {
  id: string;
  name: string;
  roleKey:
    | 'receiving'
    | 'robotOps'
    | 'outbound'
    | 'assistant'
    | 'pharmacist'
    | 'manager';
  zone: string;
  shift: string;
}

export interface Assumptions {
  dieselPriceUzs: number;
  petrolPriceUzs: number;
  cngPriceUzs: number;
  robotSpeedPxPerSec: number;
  avgTruckSpeedKmh: number;
  manualPickSecPerOrder: number;
  autoPickSecPerOrder: number;
  manualErrorRatePct: number;
  autoErrorRatePct: number;
  manualStaffHourlyUzs: number;
  nearExpiryDays: number;
  lowStockThreshold: number;
}

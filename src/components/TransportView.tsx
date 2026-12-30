import { useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  MapPin,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Route,
  Snowflake,
  Trash2,
  Truck,
  Warehouse,
  WifiOff,
  X,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type {
  FuelType,
  Pharmacy,
  RouteTrip,
  Vehicle,
  WarehouseLocation,
  WarehouseOrder,
} from '../types/pharma';
import type { RoutingErrorKind } from '../utils/osrmRouting';
import { PharmacyDetailModal } from './PharmacyDetailModal';
import {
  getVehicleColor,
  type MapPickMode,
  TashkentLeafletMap,
} from './TashkentLeafletMap';

interface TransportViewProps {
  t: TranslationDict;
  warehouse: WarehouseLocation;
  pharmacies: Pharmacy[];
  vehicles: Vehicle[];
  trips: RouteTrip[];
  orders: WarehouseOrder[];
  routingLoading: boolean;
  routingError: RoutingErrorKind;
  onOptimizeRoutes: () => void;
  onDispatchTrips: () => void;
  onUpdateWarehouse: (wh: WarehouseLocation) => void;
  onAddPharmacy: (data: Omit<Pharmacy, 'id'>) => void;
  onUpdatePharmacy: (ph: Pharmacy) => void;
  onDeletePharmacy: (phId: string) => void;
  onAddVehicle: (data: Omit<Vehicle, 'id'>) => void;
  onUpdateVehicle: (veh: Vehicle) => void;
  onDeleteVehicle: (vehId: string) => void;
}

function generateNearbyCoords(
  warehouse: WarehouseLocation,
  seed: number,
): { lat: number; lng: number; x: number; y: number } {
  const angle = (seed * 2.39996) % (Math.PI * 2);
  const dLat = Math.sin(angle) * (0.025 + (seed % 3) * 0.015);
  const dLng = Math.cos(angle) * (0.035 + (seed % 3) * 0.02);
  const lat = Number((warehouse.lat + dLat).toFixed(5));
  const lng = Number((warehouse.lng + dLng).toFixed(5));
  return { lat, lng, x: 470, y: 295 };
}

export function TransportView({
  t,
  warehouse,
  pharmacies,
  vehicles,
  trips,
  orders,
  routingLoading,
  routingError,
  onOptimizeRoutes,
  onDispatchTrips,
  onUpdateWarehouse,
  onAddPharmacy,
  onUpdatePharmacy,
  onDeletePharmacy,
  onAddVehicle,
  onUpdateVehicle,
  onDeleteVehicle,
}: TransportViewProps) {
  const pharmacyMap = new Map(pharmacies.map((p) => [p.id, p]));
  const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));
  const vehicleIndexMap = new Map(vehicles.map((v, i) => [v.id, i]));

  const [pickMode, setPickMode] = useState<MapPickMode>('view');
  const [selectedPharmacyId, setSelectedPharmacyId] = useState<string | null>(null);

  // Delete confirmation states (no window.confirm)
  const [confirmDelVeh, setConfirmDelVeh] = useState<string | null>(null);
  const [confirmDelPh, setConfirmDelPh] = useState<string | null>(null);

  // Warehouse edit modal
  const [whModalOpen, setWhModalOpen] = useState(false);
  const [wName, setWName] = useState(warehouse.name);
  const [wDistrict, setWDistrict] = useState(warehouse.district);
  const [wLat, setWLat] = useState(warehouse.lat);
  const [wLng, setWLng] = useState(warehouse.lng);

  // Vehicle Modal state
  const [vehModalOpen, setVehModalOpen] = useState(false);
  const [editingVeh, setEditingVeh] = useState<Vehicle | null>(null);
  const [vName, setVName] = useState('');
  const [vPlate, setVPlate] = useState('');
  const [vRefrig, setVRefrig] = useState(false);
  const [vCapKg, setVCapKg] = useState(380);
  const [vCapL, setVCapL] = useState(600);
  const [vFuelType, setVFuelType] = useState<FuelType>('petrol');
  const [vFuelPer100, setVFuelPer100] = useState(11.5);

  // Pharmacy Modal state
  const [phModalOpen, setPhModalOpen] = useState(false);
  const [editingPh, setEditingPh] = useState<Pharmacy | null>(null);
  const [pName, setPName] = useState('');
  const [pDistrict, setPDistrict] = useState('');
  const [pAddress, setPAddress] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [pEmail, setPEmail] = useState('');
  const [pContact, setPContact] = useState('');
  const [pHours, setPHours] = useState('08:00–22:00');
  const [pDemandKg, setPDemandKg] = useState(45);
  const [pDemandL, setPDemandL] = useState(80);
  const [pCold, setPCold] = useState(false);
  const [pLat, setPLat] = useState(warehouse.lat);
  const [pLng, setPLng] = useState(warehouse.lng);

  const openEditWarehouse = () => {
    setWName(warehouse.name);
    setWDistrict(warehouse.district);
    setWLat(warehouse.lat);
    setWLng(warehouse.lng);
    setWhModalOpen(true);
  };

  const submitWarehouse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wName.trim()) return;
    onUpdateWarehouse({
      ...warehouse,
      name: wName.trim(),
      district: wDistrict.trim() || warehouse.district,
      lat: Number(Number(wLat).toFixed(5)) || warehouse.lat,
      lng: Number(Number(wLng).toFixed(5)) || warehouse.lng,
    });
    setWhModalOpen(false);
  };

  const handleMoveWarehouseFromMap = (lat: number, lng: number) => {
    onUpdateWarehouse({
      ...warehouse,
      lat,
      lng,
    });
    setPickMode('view');
  };

  const handleMovePharmacyFromMap = (pharmacyId: string, lat: number, lng: number) => {
    const existing = pharmacyMap.get(pharmacyId);
    if (!existing) return;
    onUpdatePharmacy({
      ...existing,
      lat,
      lng,
    });
  };

  const openAddVehicle = () => {
    setEditingVeh(null);
    setVName(`Toshkent-Van 0${vehicles.length + 1}`);
    setVPlate(`01 D ${Math.floor(100 + Math.random() * 899)} MF`);
    setVRefrig(false);
    setVCapKg(380);
    setVCapL(600);
    setVFuelType('cng');
    setVFuelPer100(10.5);
    setVehModalOpen(true);
  };

  const openEditVehicle = (v: Vehicle) => {
    setEditingVeh(v);
    setVName(v.name);
    setVPlate(v.plate);
    setVRefrig(v.refrigerated);
    setVCapKg(v.capacityKg);
    setVCapL(v.capacityVolumeL);
    setVFuelType(v.fuelType);
    setVFuelPer100(v.fuelPer100Km);
    setVehModalOpen(true);
  };

  const submitVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim() || !vPlate.trim()) return;
    const payload = {
      name: vName.trim(),
      plate: vPlate.trim().toUpperCase(),
      refrigerated: vRefrig,
      capacityKg: Math.max(50, Number(vCapKg) || 300),
      capacityVolumeL: Math.max(50, Number(vCapL) || 500),
      fuelType: vFuelType,
      fuelPer100Km: Math.max(1, Number(vFuelPer100) || 10),
    };
    if (editingVeh) {
      onUpdateVehicle({ ...editingVeh, ...payload });
    } else {
      onAddVehicle(payload);
    }
    setVehModalOpen(false);
  };

  const openAddPharmacy = (presetCoords?: { lat: number; lng: number }) => {
    const coords = presetCoords ?? generateNearbyCoords(warehouse, pharmacies.length + 1);
    setEditingPh(null);
    setPName('');
    setPDistrict('Chilonzor');
    setPAddress('');
    setPPhone('+998 71 ');
    setPEmail('');
    setPContact('');
    setPHours('08:00–22:00');
    setPDemandKg(45);
    setPDemandL(80);
    setPCold(false);
    setPLat(Number(coords.lat.toFixed(5)));
    setPLng(Number(coords.lng.toFixed(5)));
    setPickMode('view');
    setPhModalOpen(true);
  };

  const openEditPharmacy = (p: Pharmacy) => {
    setEditingPh(p);
    setPName(p.name);
    setPDistrict(p.district);
    setPAddress(p.address ?? '');
    setPPhone(p.phone ?? '');
    setPEmail(p.email ?? '');
    setPContact(p.contactPerson ?? '');
    setPHours(p.workingHours ?? '08:00–22:00');
    setPDemandKg(p.demandKg);
    setPDemandL(p.demandVolumeL);
    setPCold(p.requiresCold);
    setPLat(Number(p.lat.toFixed(5)));
    setPLng(Number(p.lng.toFixed(5)));
    setPhModalOpen(true);
  };

  const submitPharmacy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim() || !pDistrict.trim()) return;
    const safeLat = Number(Number(pLat).toFixed(5)) || warehouse.lat;
    const safeLng = Number(Number(pLng).toFixed(5)) || warehouse.lng;
    const payload = {
      name: pName.trim(),
      district: pDistrict.trim(),
      address: pAddress.trim() || pDistrict.trim(),
      phone: pPhone.trim(),
      email: pEmail.trim(),
      contactPerson: pContact.trim(),
      workingHours: pHours.trim() || '08:00–22:00',
      demandKg: Math.max(5, Number(pDemandKg) || 40),
      demandVolumeL: Math.max(10, Number(pDemandL) || 70),
      requiresCold: pCold,
      lat: safeLat,
      lng: safeLng,
    };
    if (editingPh) {
      onUpdatePharmacy({
        ...editingPh,
        ...payload,
      });
    } else {
      onAddPharmacy({
        ...payload,
        x: 470,
        y: 295,
      });
    }
    setPhModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#10211B]">
            {t.transport.title}
          </h1>
          <p className="text-[13.5px] text-[#435A51]">
            {t.transport.subtitle} · {t.transport.algorithmNote}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOptimizeRoutes}
            disabled={routingLoading}
            className="h-9 px-4 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#082F23] disabled:opacity-60 cursor-pointer whitespace-nowrap transition-colors"
          >
            {routingLoading ? (
              <Loader2 className="w-3.5 h-3.5 text-[#E4BE67] animate-spin" />
            ) : (
              <Route className="w-3.5 h-3.5 text-[#E4BE67]" />
            )}
            {t.transport.optimizeBtn}
          </button>
          <button
            type="button"
            onClick={onDispatchTrips}
            disabled={trips.length === 0}
            className="h-9 px-4 rounded-lg bg-[#1B5E7A] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#144960] disabled:opacity-45 cursor-pointer whitespace-nowrap transition-colors"
          >
            <Play className="w-3.5 h-3.5" />
            {t.transport.startTrips}
          </button>
        </div>
      </div>

      {/* OSRM Loading / Offline / Error Alerts */}
      {routingLoading && (
        <div className="px-4 py-2.5 rounded-xl bg-[#EAF4EF] border border-[#BFD5C8] text-[#0B3D2E] text-[12.5px] font-medium flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <span>{t.transport.osrmLoading}</span>
        </div>
      )}

      {routingError && !routingLoading && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-[#FDF3E3] border border-[#E5C585] text-[#7A5207] text-[12.5px] flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 font-medium">
            {routingError === 'offline' ? (
              <WifiOff className="w-4 h-4 shrink-0 text-[#A66A08]" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 text-[#A66A08]" />
            )}
            <span>
              {routingError === 'offline'
                ? t.transport.offlineError
                : t.transport.osrmError}
            </span>
          </div>
          <button
            type="button"
            onClick={onOptimizeRoutes}
            className="h-8 px-3 rounded-lg bg-[#9A6D14] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#7A5207] cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {t.transport.retryBtn}
          </button>
        </div>
      )}

      {/* Main Real Tashkent Map + Fleet Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-4 items-start">
        <div className="bg-white border border-[#D5E0D9] rounded-xl overflow-hidden shadow-xs relative">
          <div className="px-4 py-2.5 border-b border-[#E2EAE4] bg-[#F8FBF9] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#435A51]">
            <span className="font-bold text-[#10211B]">
              {t.transport.mapTitle}
            </span>
            <div className="flex flex-wrap items-center gap-3">
              {trips.map((trip, i) => {
                const v = vehicleMap.get(trip.vehicleId);
                const vIdx = vehicleIndexMap.get(trip.vehicleId) ?? i;
                return (
                  <span key={trip.id} className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-[#10211B]">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: getVehicleColor(vIdx) }}
                    />
                    {v?.name ?? trip.vehicleId}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="pt-2">
            <TashkentLeafletMap
              t={t}
              warehouse={warehouse}
              pharmacies={pharmacies}
              vehicles={vehicles}
              trips={trips}
              pickMode={pickMode}
              onChangePickMode={setPickMode}
              onMoveWarehouse={handleMoveWarehouseFromMap}
              onMovePharmacy={handleMovePharmacyFromMap}
              onMapClickAddPharmacy={(lat, lng) => openAddPharmacy({ lat, lng })}
              onEditPharmacy={openEditPharmacy}
              onSelectPharmacy={(ph) => setSelectedPharmacyId(ph.id)}
              onRetryRouting={onOptimizeRoutes}
            />
          </div>

          {/* Warehouse Location Summary Strip */}
          <div className="px-4 py-2.5 border-t border-[#E2EAE4] bg-[#F8FBF9] flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <div className="flex flex-wrap items-center gap-2 text-[#2F473E]">
              <Warehouse className="w-4 h-4 text-[#0B3D2E] shrink-0" />
              <span className="font-bold text-[#10211B]">{warehouse.name}</span>
              <span className="text-[#5E736A]">· {warehouse.district}</span>
              <span className="font-mono text-[11.5px] text-[#435A51]">
                ({warehouse.lat.toFixed(5)}, {warehouse.lng.toFixed(5)})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPickMode(pickMode === 'moveWarehouse' ? 'view' : 'moveWarehouse')}
                className="text-[#1B5E7A] font-semibold hover:underline cursor-pointer"
              >
                {t.transport.moveOnMap}
              </button>
              <span className="text-[#C9D6CE]" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={openEditWarehouse}
                className="inline-flex items-center gap-1 text-[#0B3D2E] font-semibold hover:underline cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                {t.transport.editWarehouse}
              </button>
            </div>
          </div>
        </div>

        {/* Fleet Overview Sidebar with Vehicle CRUD */}
        <div className="girih-light-bg border border-[#D5E0D9] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#D5E0D9]">
            <h2 className="text-[13.5px] font-bold text-[#10211B] flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#0B3D2E]" />
              {t.transport.fleetTitle} ({vehicles.length})
            </h2>
            <button
              type="button"
              onClick={openAddVehicle}
              className="h-7 px-2.5 rounded-md bg-[#0B3D2E] text-[#FAF6EB] text-[11.5px] font-semibold inline-flex items-center gap-1 hover:bg-[#082F23] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#E4BE67]" />
              {t.crud.add}
            </button>
          </div>

          {vehicles.map((v, i) => {
            const trip = trips.find((tr) => tr.vehicleId === v.id);
            const color = getVehicleColor(i);
            const fuelUnit =
              v.fuelType === 'cng' ? t.transport.units.m3 : t.transport.units.liters;
            return (
              <div
                key={v.id}
                className="pt-3 border-t border-[#DDE6DF] first:border-t-0 first:pt-0 space-y-1.5 text-[12.5px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <span className="font-bold text-[#10211B] truncate">
                      {v.name}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#5E736A] shrink-0">
                    {v.plate}
                  </span>
                </div>

                <div className="text-[12px] text-[#435A51] flex items-center justify-between gap-1.5">
                  {v.refrigerated ? (
                    <span className="text-[#1E6F9F] font-semibold inline-flex items-center gap-1">
                      <Snowflake className="w-3.5 h-3.5" />
                      {t.transport.refrigerated}
                    </span>
                  ) : (
                    <span>{t.transport.ambient}</span>
                  )}
                  {trip && (
                    <span className="font-mono text-[11px] text-[#5E736A]">
                      {trip.distanceKm} {t.transport.units.km}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11.5px] text-[#435A51]">
                  <span>
                    {t.transport.capacity}:{' '}
                    <strong className="font-mono text-[#10211B]">
                      {v.capacityKg} kg / {v.capacityVolumeL} L
                    </strong>
                  </span>
                  <span>
                    {t.transport.fuelTypes[v.fuelType]}:{' '}
                    <strong className="font-mono text-[#10211B]">
                      {v.fuelPer100Km} {fuelUnit}
                    </strong>
                  </span>
                </div>

                {trip && (
                  <div className="pt-1">
                    <div className="flex justify-between text-[11.5px] mb-1">
                      <span className="text-[#5E736A]">{t.transport.cols.fill}</span>
                      <span className="font-mono font-bold text-[#10211B] tabular-nums">
                        {trip.fillPercent}% ({trip.loadKg} kg)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#DCE6DF] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${trip.fillPercent}%`, backgroundColor: color }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2.5 pt-0.5 text-[11.5px]">
                  <button
                    type="button"
                    onClick={() => openEditVehicle(v)}
                    className="inline-flex items-center gap-1 font-semibold text-[#0B3D2E] hover:underline cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    {t.crud.edit}
                  </button>
                  <span className="text-[#C9D6CE]" aria-hidden="true">·</span>
                  {confirmDelVeh === v.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteVehicle(v.id);
                        setConfirmDelVeh(null);
                      }}
                      className="font-bold text-[#A62323] underline cursor-pointer"
                    >
                      {t.crud.confirmDelete}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelVeh(v.id)}
                      className="inline-flex items-center gap-1 font-semibold text-[#A62323] hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      {t.crud.delete}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Trip Calculation Breakdown Table */}
      <div className="bg-white border border-[#D5E0D9] rounded-xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-[#E2EAE4] bg-[#F8FBF9] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[14px] font-bold text-[#10211B]">
            {t.transport.tripsTitle}
          </h2>
          <span className="text-[12px] text-[#5E736A]">
            {t.transport.roadRoute}
          </span>
        </div>
        <div className="overflow-x-auto custom-scroll">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-[#D5E0D9] bg-[#EEF4F0] text-[12px] font-semibold text-[#2F473E]">
                <th className="py-2.5 px-3">{t.transport.cols.vehicle}</th>
                <th className="py-2.5 px-3">{t.transport.cols.stops}</th>
                <th className="py-2.5 px-3 text-right">{t.transport.cols.distance}</th>
                <th className="py-2.5 px-3 text-right">{t.transport.cols.time}</th>
                <th className="py-2.5 px-3 text-right">{t.transport.cols.fuel}</th>
                <th className="py-2.5 px-3 text-right">{t.transport.cols.cost}</th>
                <th className="py-2.5 px-3 text-right">{t.transport.cols.fill}</th>
                <th className="py-2.5 px-3">{t.transport.cols.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EDE8] text-[13px]">
              {trips.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[#5E736A]">
                    {t.transport.noTrips}
                  </td>
                </tr>
              ) : (
                trips.map((trip, i) => {
                  const v = vehicleMap.get(trip.vehicleId);
                  const vIdx = vehicleIndexMap.get(trip.vehicleId) ?? i;
                  const color = getVehicleColor(vIdx);
                  const stopNames = trip.pharmacyIds
                    .map((id) => pharmacyMap.get(id)?.district ?? id)
                    .join(' → ');
                  const fuelUnit =
                    v?.fuelType === 'cng'
                      ? t.transport.units.m3
                      : t.transport.units.liters;
                  return (
                    <tr key={trip.id} className="hover:bg-[#F4F8F5] transition-colors">
                      <td className="py-2.5 px-3 font-semibold text-[#10211B] whitespace-nowrap">
                        <span
                          className="inline-block w-2.5 h-2.5 rounded-sm mr-2 align-middle"
                          style={{ backgroundColor: color }}
                        />
                        {v?.name ?? trip.vehicleId}
                        {trip.requiresCold && (
                          <span className="ml-1.5 text-[#1E6F9F] text-[11.5px] font-mono font-semibold">
                            {t.transport.coldBadge}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-[12px] text-[#435A51] max-w-[260px] truncate" title={stopNames}>
                        {stopNames}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right text-[#10211B]">
                        {trip.distanceKm} {t.transport.units.km}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right text-[#10211B]">
                        {trip.durationMin} {t.transport.units.min}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right text-[#10211B]">
                        {trip.fuelUsed} {fuelUnit}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right text-[#10211B]">
                        {trip.fuelCostUzs.toLocaleString()} {t.transport.units.uzs}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right font-bold text-[#0B3D2E]">
                        {trip.fillPercent}%
                      </td>
                      <td className="py-2.5 px-3 text-[12px] whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={
                              trip.status === 'delivered'
                                ? 'text-[#0B3D2E] font-semibold'
                                : trip.status === 'enRoute'
                                  ? 'text-[#1B5E7A] font-semibold'
                                  : 'text-[#435A51]'
                            }
                          >
                            {t.transport.tripStatuses[trip.status]}
                          </span>
                          <span className="text-[#C9D6CE]" aria-hidden="true">·</span>
                          <span
                            className={`text-[11px] font-medium ${
                              trip.routeSource === 'osrm'
                                ? 'text-[#0B3D2E]'
                                : 'text-[#9A6D14]'
                            }`}
                          >
                            {trip.routeSource === 'osrm'
                              ? t.transport.routeSourceOsrm
                              : t.transport.routeSourceFallback}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pharmacies Management Table (Add / Edit / Delete) */}
      <div className="bg-white border border-[#D5E0D9] rounded-xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-[#E2EAE4] bg-[#F8FBF9] flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[14px] font-bold text-[#10211B] inline-flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#0B3D2E]" />
            {t.transport.pharmaciesTitle} ({pharmacies.length})
          </h2>
          <button
            type="button"
            onClick={() => openAddPharmacy()}
            className="h-8 px-3 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#082F23] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-[#E4BE67]" />
            {t.crud.addPharmacy}
          </button>
        </div>
        <div className="overflow-x-auto custom-scroll">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-[#D5E0D9] bg-[#EEF4F0] text-[12px] font-semibold text-[#2F473E]">
                <th className="py-2.5 px-3">№</th>
                <th className="py-2.5 px-3">{t.crud.fields.name}</th>
                <th className="py-2.5 px-3">{t.crud.fields.district}</th>
                <th className="py-2.5 px-3">{t.transport.coordinates}</th>
                <th className="py-2.5 px-3 text-right">{t.crud.fields.demandKg}</th>
                <th className="py-2.5 px-3 text-right">{t.crud.fields.demandVolumeL}</th>
                <th className="py-2.5 px-3">{t.medicines.cols.temp}</th>
                <th className="py-2.5 px-3 text-right">{t.crud.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EDE8] text-[13px]">
              {pharmacies.map((p, idx) => (
                <tr key={p.id} className="hover:bg-[#F4F8F5] transition-colors">
                  <td className="py-2.5 px-3 font-mono text-[12px] text-[#5E736A]">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-[#10211B]">
                    <button
                      type="button"
                      onClick={() => setSelectedPharmacyId(p.id)}
                      className="text-left hover:text-[#0B3D2E] hover:underline cursor-pointer"
                    >
                      {p.name}
                    </button>
                  </td>
                  <td className="py-2.5 px-3 text-[#435A51]">
                    {p.district}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11.5px] text-[#5E736A] whitespace-nowrap">
                    {p.lat.toFixed(4)}, {p.lng.toFixed(4)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right text-[#10211B]">
                    {p.demandKg} {t.transport.units.kg}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right text-[#10211B]">
                    {p.demandVolumeL} {t.transport.units.vol}
                  </td>
                  <td className="py-2.5 px-3 text-[12px]">
                    {p.requiresCold ? (
                      <span className="text-[#1E6F9F] font-semibold inline-flex items-center gap-1">
                        <Snowflake className="w-3.5 h-3.5" />
                        2–8 °C
                      </span>
                    ) : (
                      <span className="text-[#435A51]">15–25 °C</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2 text-[12px]">
                      <button
                        type="button"
                        onClick={() => openEditPharmacy(p)}
                        className="text-[#0B3D2E] hover:underline font-semibold cursor-pointer"
                        aria-label={t.crud.edit}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {confirmDelPh === p.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            onDeletePharmacy(p.id);
                            setConfirmDelPh(null);
                          }}
                          className="text-[#A62323] font-bold underline cursor-pointer"
                        >
                          {t.crud.confirmDelete}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDelPh(p.id)}
                          className="text-[#A62323] hover:underline font-semibold cursor-pointer"
                          aria-label={t.crud.delete}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Warehouse Modal */}
      {whModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#082F23]/55 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setWhModalOpen(false)}
        >
          <form
            onSubmit={submitWarehouse}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-xl border border-[#C9D6CE] shadow-2xl overflow-hidden"
          >
            <div className="girih-header-bg px-5 py-3.5 text-white flex items-center justify-between">
              <h2 className="text-[15.5px] font-bold text-[#FAF6EB]">
                {t.transport.editWarehouse}
              </h2>
              <button
                type="button"
                onClick={() => setWhModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#C7DDD4] hover:text-white hover:bg-[#145440] cursor-pointer"
                aria-label={t.crud.cancel}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="h-[2px] girih-band-strip" aria-hidden="true" />

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.name} *</span>
                <input
                  required
                  type="text"
                  value={wName}
                  onChange={(e) => setWName(e.target.value)}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.district}</span>
                <input
                  type="text"
                  value={wDistrict}
                  onChange={(e) => setWDistrict(e.target.value)}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">Lat</span>
                <input
                  type="number"
                  step="0.00001"
                  value={wLat}
                  onChange={(e) => setWLat(Number(e.target.value))}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">Lng</span>
                <input
                  type="number"
                  step="0.00001"
                  value={wLng}
                  onChange={(e) => setWLng(Number(e.target.value))}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>
            </div>

            <div className="px-5 py-3.5 border-t border-[#E5ECE7] bg-[#F8FBF9] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWhModalOpen(false)}
                className="h-9 px-4 rounded-lg border border-[#C9D6CE] bg-white text-[12.5px] font-medium cursor-pointer"
              >
                {t.crud.cancel}
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12.5px] font-semibold hover:bg-[#082F23] cursor-pointer"
              >
                {t.crud.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Vehicle Modal */}
      {vehModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#082F23]/55 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setVehModalOpen(false)}
        >
          <form
            onSubmit={submitVehicle}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-xl border border-[#C9D6CE] shadow-2xl overflow-hidden"
          >
            <div className="girih-header-bg px-5 py-3.5 text-white flex items-center justify-between">
              <h2 className="text-[15.5px] font-bold text-[#FAF6EB]">
                {editingVeh ? t.crud.editVehicle : t.crud.addVehicle}
              </h2>
              <button
                type="button"
                onClick={() => setVehModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#C7DDD4] hover:text-white hover:bg-[#145440] cursor-pointer"
                aria-label={t.crud.cancel}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="h-[2px] girih-band-strip" aria-hidden="true" />

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.name} *</span>
                <input
                  required
                  type="text"
                  value={vName}
                  onChange={(e) => setVName(e.target.value)}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.plate} *</span>
                <input
                  required
                  type="text"
                  value={vPlate}
                  onChange={(e) => setVPlate(e.target.value)}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.fuelType}</span>
                <select
                  value={vFuelType}
                  onChange={(e) => setVFuelType(e.target.value as FuelType)}
                  className="w-full h-9 px-2.5 bg-white border border-[#C9D6CE] rounded-lg"
                >
                  <option value="diesel">{t.transport.fuelTypes.diesel}</option>
                  <option value="petrol">{t.transport.fuelTypes.petrol}</option>
                  <option value="cng">{t.transport.fuelTypes.cng}</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.capacityKg}</span>
                <input
                  type="number"
                  min={50}
                  value={vCapKg}
                  onChange={(e) => setVCapKg(Number(e.target.value))}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.capacityVolumeL}</span>
                <input
                  type="number"
                  min={50}
                  value={vCapL}
                  onChange={(e) => setVCapL(Number(e.target.value))}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.fuelPer100Km}</span>
                <input
                  type="number"
                  step="0.1"
                  min={1}
                  value={vFuelPer100}
                  onChange={(e) => setVFuelPer100(Number(e.target.value))}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="sm:col-span-2 flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={vRefrig}
                  onChange={(e) => setVRefrig(e.target.checked)}
                  className="w-4 h-4 accent-[#1E6F9F]"
                />
                <span className="font-medium text-[#1E6F9F] inline-flex items-center gap-1">
                  <Snowflake className="w-3.5 h-3.5" />
                  {t.crud.fields.refrigerated}
                </span>
              </label>
            </div>

            <div className="px-5 py-3.5 border-t border-[#E5ECE7] bg-[#F8FBF9] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setVehModalOpen(false)}
                className="h-9 px-4 rounded-lg border border-[#C9D6CE] bg-white text-[12.5px] font-medium cursor-pointer"
              >
                {t.crud.cancel}
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12.5px] font-semibold hover:bg-[#082F23] cursor-pointer"
              >
                {t.crud.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Pharmacy Modal */}
      {phModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#082F23]/55 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPhModalOpen(false)}
        >
          <form
            onSubmit={submitPharmacy}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-xl border border-[#C9D6CE] shadow-2xl overflow-hidden"
          >
            <div className="girih-header-bg px-5 py-3.5 text-white flex items-center justify-between">
              <h2 className="text-[15.5px] font-bold text-[#FAF6EB]">
                {editingPh ? t.crud.editPharmacy : t.crud.addPharmacy}
              </h2>
              <button
                type="button"
                onClick={() => setPhModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#C7DDD4] hover:text-white hover:bg-[#145440] cursor-pointer"
                aria-label={t.crud.cancel}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="h-[2px] girih-band-strip" aria-hidden="true" />

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.name} *</span>
                <input
                  required
                  type="text"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.district} *</span>
                <input
                  required
                  type="text"
                  value={pDistrict}
                  onChange={(e) => setPDistrict(e.target.value)}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.workingHours}</span>
                <input
                  type="text"
                  value={pHours}
                  onChange={(e) => setPHours(e.target.value)}
                  placeholder="08:00–22:00"
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.address}</span>
                <input
                  type="text"
                  value={pAddress}
                  onChange={(e) => setPAddress(e.target.value)}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.contactPerson}</span>
                <input
                  type="text"
                  value={pContact}
                  onChange={(e) => setPContact(e.target.value)}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.phone}</span>
                <input
                  type="text"
                  value={pPhone}
                  onChange={(e) => setPPhone(e.target.value)}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.email}</span>
                <input
                  type="email"
                  value={pEmail}
                  onChange={(e) => setPEmail(e.target.value)}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">Lat</span>
                <input
                  type="number"
                  step="0.00001"
                  value={pLat}
                  onChange={(e) => setPLat(Number(e.target.value))}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">Lng</span>
                <input
                  type="number"
                  step="0.00001"
                  value={pLng}
                  onChange={(e) => setPLng(Number(e.target.value))}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.demandKg}</span>
                <input
                  type="number"
                  min={5}
                  value={pDemandKg}
                  onChange={(e) => setPDemandKg(Number(e.target.value))}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.demandVolumeL}</span>
                <input
                  type="number"
                  min={10}
                  value={pDemandL}
                  onChange={(e) => setPDemandL(Number(e.target.value))}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="sm:col-span-2 flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pCold}
                  onChange={(e) => setPCold(e.target.checked)}
                  className="w-4 h-4 accent-[#1E6F9F]"
                />
                <span className="font-medium text-[#1E6F9F] inline-flex items-center gap-1">
                  <Snowflake className="w-3.5 h-3.5" />
                  {t.crud.fields.requiresCold}
                </span>
              </label>
            </div>

            <div className="px-5 py-3.5 border-t border-[#E5ECE7] bg-[#F8FBF9] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPhModalOpen(false)}
                className="h-9 px-4 rounded-lg border border-[#C9D6CE] bg-white text-[12.5px] font-medium cursor-pointer"
              >
                {t.crud.cancel}
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12.5px] font-semibold hover:bg-[#082F23] cursor-pointer"
              >
                {t.crud.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Pharmacy Detail Card opened from map pin or table row */}
      {selectedPharmacyId && pharmacyMap.get(selectedPharmacyId) && (
        <PharmacyDetailModal
          t={t}
          pharmacy={pharmacyMap.get(selectedPharmacyId)!}
          orders={orders}
          trips={trips}
          vehicles={vehicles}
          onClose={() => setSelectedPharmacyId(null)}
          onEdit={(ph) => openEditPharmacy(ph)}
          onDelete={(phId) => onDeletePharmacy(phId)}
        />
      )}
    </div>
  );
}

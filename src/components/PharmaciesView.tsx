import { useMemo, useState } from 'react';
import {
  ClipboardList,
  Clock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Snowflake,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type {
  Pharmacy,
  RouteTrip,
  Vehicle,
  WarehouseLocation,
  WarehouseOrder,
} from '../types/pharma';
import {
  DeliveryStatusBadge,
  getPharmacyDeliveryInfo,
  PharmacyDetailModal,
} from './PharmacyDetailModal';

interface PharmaciesViewProps {
  t: TranslationDict;
  warehouse: WarehouseLocation;
  pharmacies: Pharmacy[];
  orders: WarehouseOrder[];
  trips: RouteTrip[];
  vehicles: Vehicle[];
  onAddPharmacy: (data: Omit<Pharmacy, 'id'>) => void;
  onUpdatePharmacy: (pharmacy: Pharmacy) => void;
  onDeletePharmacy: (pharmacyId: string) => void;
  onOpenTransport: () => void;
}

function generateNearbyCoords(warehouse: WarehouseLocation, seed: number) {
  const angle = (seed * 2.39996) % (Math.PI * 2);
  const dLat = Math.sin(angle) * (0.025 + (seed % 3) * 0.015);
  const dLng = Math.cos(angle) * (0.035 + (seed % 3) * 0.02);
  return {
    lat: Number((warehouse.lat + dLat).toFixed(5)),
    lng: Number((warehouse.lng + dLng).toFixed(5)),
  };
}

export function PharmaciesView({
  t,
  warehouse,
  pharmacies,
  orders,
  trips,
  vehicles,
  onAddPharmacy,
  onUpdatePharmacy,
  onDeletePharmacy,
  onOpenTransport,
}: PharmaciesViewProps) {
  const [search, setSearch] = useState('');
  const [selectedPharmacyId, setSelectedPharmacyId] = useState<string | null>(null);
  const [confirmDelId, setConfirmDelId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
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

  const filteredPharmacies = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pharmacies;
    return pharmacies.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        (p.address ?? '').toLowerCase().includes(q) ||
        (p.contactPerson ?? '').toLowerCase().includes(q) ||
        (p.phone ?? '').toLowerCase().includes(q) ||
        (p.email ?? '').toLowerCase().includes(q),
    );
  }, [pharmacies, search]);

  const selectedPharmacy = useMemo(
    () => pharmacies.find((p) => p.id === selectedPharmacyId) ?? null,
    [pharmacies, selectedPharmacyId],
  );

  const openAdd = () => {
    const coords = generateNearbyCoords(warehouse, pharmacies.length + 1);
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
    setPLat(coords.lat);
    setPLng(coords.lng);
    setModalOpen(true);
  };

  const openEdit = (p: Pharmacy) => {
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
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim() || !pDistrict.trim()) return;
    const safeLat = Number(Number(pLat).toFixed(5)) || warehouse.lat;
    const safeLng = Number(Number(pLng).toFixed(5)) || warehouse.lng;
    const details = {
      name: pName.trim(),
      district: pDistrict.trim(),
      address: pAddress.trim() || `${pDistrict.trim()}`,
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
      onUpdatePharmacy({ ...editingPh, ...details });
    } else {
      onAddPharmacy({ ...details, x: 470, y: 295 });
    }
    setModalOpen(false);
  };

  const coldCount = pharmacies.filter((p) => p.requiresCold).length;
  const enRouteOrDelivered = pharmacies.filter((p) => {
    const info = getPharmacyDeliveryInfo(p.id, trips, vehicles);
    return info.status === 'enRoute' || info.status === 'delivered';
  }).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#10211B]">
            {t.pharmaciesDir.title}
          </h1>
          <p className="text-[13.5px] text-[#435A51]">
            {t.pharmaciesDir.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="h-9 px-4 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#082F23] cursor-pointer whitespace-nowrap self-start sm:self-auto transition-colors"
        >
          <Plus className="w-4 h-4 text-[#E4BE67]" />
          {t.pharmaciesDir.addBtn}
        </button>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-[#D5E0D9] rounded-xl px-4 py-3 flex items-center justify-between">
          <span className="text-[12.5px] text-[#435A51] font-medium">
            {t.transport.pharmaciesTitle}
          </span>
          <span className="text-[20px] font-bold font-mono tabular-nums text-[#0B3D2E]">
            {pharmacies.length}
          </span>
        </div>
        <div className="bg-white border border-[#D5E0D9] rounded-xl px-4 py-3 flex items-center justify-between">
          <span className="text-[12.5px] text-[#435A51] font-medium">
            {t.pharmaciesDir.coldRequired}
          </span>
          <span className="text-[20px] font-bold font-mono tabular-nums text-[#1E6F9F]">
            {coldCount}
          </span>
        </div>
        <div className="bg-white border border-[#D5E0D9] rounded-xl px-4 py-3 flex items-center justify-between">
          <span className="text-[12.5px] text-[#435A51] font-medium">
            {t.pharmaciesDir.deliveryStatuses.enRoute} / {t.pharmaciesDir.deliveryStatuses.delivered}
          </span>
          <span className="text-[20px] font-bold font-mono tabular-nums text-[#9A6D14]">
            {enRouteOrDelivered}
          </span>
        </div>
      </div>

      {/* Search & notice bar */}
      <div className="bg-white border border-[#D5E0D9] rounded-xl p-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="relative flex-1 max-w-xl">
          <Search className="w-4 h-4 text-[#5E736A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.pharmaciesDir.searchPlaceholder}
            className="w-full h-9 pl-9 pr-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg text-[13px] text-[#10211B] placeholder:text-[#6B8077] focus:outline-none focus:ring-2 focus:ring-[#C6922B]/60 focus:border-[#0B3D2E]"
          />
        </div>
        <span className="text-[12px] text-[#5E736A]">
          {t.pharmaciesDir.fictionalNote}
        </span>
      </div>

      {/* Pharmacy cards grid */}
      {filteredPharmacies.length === 0 ? (
        <div className="bg-white border border-[#D5E0D9] rounded-xl py-12 px-4 text-center text-[13.5px] text-[#5E736A]">
          {pharmacies.length === 0 ? t.pharmaciesDir.empty : t.pharmaciesDir.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredPharmacies.map((p) => {
            const phOrders = orders.filter((o) => o.pharmacyId === p.id);
            const totalBoxes = phOrders.reduce((acc, o) => acc + o.quantity, 0);
            const delivery = getPharmacyDeliveryInfo(p.id, trips, vehicles);

            return (
              <article
                key={p.id}
                className="bg-white border border-[#D5E0D9] rounded-xl overflow-hidden shadow-xs hover:border-[#0B3D2E]/45 transition-colors flex flex-col"
              >
                <div className="px-4 py-3 bg-[#F8FBF9] border-b border-[#E2EAE4] flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => setSelectedPharmacyId(p.id)}
                      className="text-left text-[15px] font-bold text-[#10211B] hover:text-[#0B3D2E] hover:underline cursor-pointer block truncate max-w-full"
                    >
                      {p.name}
                    </button>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className="text-[12px] text-[#435A51]">
                        {p.district}
                      </span>
                      {p.requiresCold && (
                        <span className="text-[11px] font-semibold text-[#1E6F9F] inline-flex items-center gap-0.5">
                          <Snowflake className="w-3 h-3" />
                          2–8 °C
                        </span>
                      )}
                    </div>
                  </div>
                  <DeliveryStatusBadge t={t} status={delivery.status} />
                </div>

                <div className="p-4 space-y-2 text-[12.5px] flex-1">
                  <div className="flex items-start gap-2 text-[#2F473E]">
                    <MapPin className="w-3.5 h-3.5 text-[#0B3D2E] shrink-0 mt-0.5" />
                    <span className="break-words">{p.address || p.district}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[#2F473E]">
                    <Phone className="w-3.5 h-3.5 text-[#0B3D2E] shrink-0" />
                    <span className="font-mono text-[12px]">{p.phone || '—'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[#2F473E]">
                    <Mail className="w-3.5 h-3.5 text-[#0B3D2E] shrink-0" />
                    <span className="text-[#1B5E7A] truncate">{p.email || '—'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[#2F473E]">
                    <User className="w-3.5 h-3.5 text-[#0B3D2E] shrink-0" />
                    <span className="font-medium text-[#10211B]">{p.contactPerson || '—'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[#2F473E]">
                    <Clock className="w-3.5 h-3.5 text-[#0B3D2E] shrink-0" />
                    <span className="font-mono text-[12px]">{p.workingHours || '—'}</span>
                  </div>

                  <div className="pt-2.5 mt-2 border-t border-[#E6EDE8] flex items-center justify-between text-[12px]">
                    <span className="inline-flex items-center gap-1.5 text-[#435A51]">
                      <ClipboardList className="w-3.5 h-3.5 text-[#0B3D2E]" />
                      {t.pharmaciesDir.ordersCount}:{' '}
                      <strong className="font-mono text-[#10211B]">{phOrders.length}</strong>
                    </span>
                    <span className="text-[#5E736A]">
                      {t.pharmaciesDir.totalBoxes}:{' '}
                      <strong className="font-mono text-[#10211B]">{totalBoxes}</strong>
                    </span>
                  </div>
                </div>

                <div className="px-4 py-2.5 border-t border-[#E2EAE4] bg-[#F8FBF9] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPharmacyId(p.id)}
                    className="h-8 px-3 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12px] font-semibold hover:bg-[#082F23] cursor-pointer"
                  >
                    {t.pharmaciesDir.openCard}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="h-8 w-8 rounded-lg border border-[#C9D6CE] bg-white text-[#0B3D2E] inline-flex items-center justify-center hover:bg-[#EAF2EE] cursor-pointer"
                      aria-label={t.crud.edit}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {confirmDelId === p.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          onDeletePharmacy(p.id);
                          setConfirmDelId(null);
                        }}
                        className="h-8 px-2.5 rounded-lg bg-[#A62323] text-white text-[11.5px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {t.crud.confirmDelete}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDelId(p.id)}
                        className="h-8 w-8 rounded-lg border border-[#E3C1C1] bg-white text-[#A62323] inline-flex items-center justify-center hover:bg-[#FDF2F2] cursor-pointer"
                        aria-label={t.crud.delete}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Detail card modal */}
      {selectedPharmacy && (
        <PharmacyDetailModal
          t={t}
          pharmacy={selectedPharmacy}
          orders={orders}
          trips={trips}
          vehicles={vehicles}
          onClose={() => setSelectedPharmacyId(null)}
          onEdit={openEdit}
          onDelete={onDeletePharmacy}
          onViewOnMap={() => onOpenTransport()}
        />
      )}

      {/* Add / Edit Pharmacy modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-[#082F23]/55 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-xl border border-[#C9D6CE] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
          >
            <div className="girih-header-bg px-5 py-3.5 text-white flex items-center justify-between shrink-0">
              <h2 className="text-[15.5px] font-bold text-[#FAF6EB]">
                {editingPh ? t.crud.editPharmacy : t.crud.addPharmacy}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#C7DDD4] hover:text-white hover:bg-[#145440] cursor-pointer"
                aria-label={t.crud.cancel}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="h-[2px] girih-band-strip shrink-0" aria-hidden="true" />

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px] overflow-y-auto custom-scroll">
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

            <div className="px-5 py-3.5 border-t border-[#E5ECE7] bg-[#F8FBF9] flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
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
    </div>
  );
}

import {
  ClipboardList,
  Clock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Snowflake,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { TranslationDict } from '../i18n/translations';
import type {
  Pharmacy,
  RouteTrip,
  Vehicle,
  WarehouseOrder,
} from '../types/pharma';
import { formatSimClock } from '../utils/pharmaLogic';

interface PharmacyDetailModalProps {
  t: TranslationDict;
  pharmacy: Pharmacy;
  orders: WarehouseOrder[];
  trips: RouteTrip[];
  vehicles: Vehicle[];
  onClose: () => void;
  onEdit?: (pharmacy: Pharmacy) => void;
  onDelete?: (pharmacyId: string) => void;
  onViewOnMap?: (pharmacy: Pharmacy) => void;
}

export function getPharmacyDeliveryInfo(
  pharmacyId: string,
  trips: RouteTrip[],
  vehicles: Vehicle[],
) {
  const trip = trips.find((tr) => tr.pharmacyIds.includes(pharmacyId)) ?? null;
  if (!trip) {
    return {
      status: 'unassigned' as const,
      trip: null,
      vehicle: null,
      stopNumber: null,
    };
  }
  const vehicle = vehicles.find((v) => v.id === trip.vehicleId) ?? null;
  const stopIdx = trip.pharmacyIds.indexOf(pharmacyId);
  return {
    status: trip.status,
    trip,
    vehicle,
    stopNumber: stopIdx >= 0 ? stopIdx + 1 : null,
  };
}

export function DeliveryStatusBadge({
  t,
  status,
}: {
  t: TranslationDict;
  status: 'planned' | 'enRoute' | 'delivered' | 'unassigned';
}) {
  const styles = {
    delivered: 'bg-[#E6F4EC] text-[#0B3D2E] border-[#B6D8C5]',
    enRoute: 'bg-[#E7F3FA] text-[#1B5E7A] border-[#B8D7E8]',
    planned: 'bg-[#FBF4E3] text-[#8F600B] border-[#E8CFA0]',
    unassigned: 'bg-[#F2F5F3] text-[#5E736A] border-[#D5E0D9]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11.5px] font-semibold whitespace-nowrap ${styles[status]}`}
    >
      <Truck className="w-3 h-3 shrink-0" />
      {t.pharmaciesDir.deliveryStatuses[status]}
    </span>
  );
}

export function PharmacyDetailModal({
  t,
  pharmacy,
  orders,
  trips,
  vehicles,
  onClose,
  onEdit,
  onDelete,
  onViewOnMap,
}: PharmacyDetailModalProps) {
  const [confirmDel, setConfirmDel] = useState(false);

  const pharmacyOrders = orders.filter((o) => o.pharmacyId === pharmacy.id);
  const delivery = getPharmacyDeliveryInfo(pharmacy.id, trips, vehicles);

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-[#082F23]/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white rounded-xl border border-[#C9D6CE] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className="girih-header-bg px-5 py-4 text-white flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#E4BE67]">
              {t.pharmaciesDir.cardTitle} · {pharmacy.district}
            </div>
            <h2 className="text-[17px] font-bold text-[#FAF6EB] truncate mt-0.5">
              {pharmacy.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#C7DDD4] hover:text-white hover:bg-[#145440] cursor-pointer shrink-0"
            aria-label={t.medicines.card.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="h-[2px] girih-band-strip shrink-0" aria-hidden="true" />

        <div className="p-5 space-y-4 overflow-y-auto custom-scroll text-[13px]">
          {/* Delivery status strip */}
          <div className="p-3.5 rounded-xl bg-[#F8FBF9] border border-[#D5E0D9] flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-[11.5px] font-medium text-[#5E736A]">
                {t.pharmaciesDir.deliveryStatus}
              </div>
              <DeliveryStatusBadge t={t} status={delivery.status} />
            </div>

            {delivery.vehicle && (
              <div className="text-right text-[12px]">
                <div className="text-[#5E736A]">
                  {t.pharmaciesDir.assignedVehicle}
                </div>
                <div className="font-semibold text-[#10211B]">
                  {delivery.vehicle.name}
                  {delivery.stopNumber !== null && (
                    <span className="font-mono text-[#0B3D2E] ml-1.5">
                      #{delivery.stopNumber}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Contact details grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-start gap-2.5 sm:col-span-2">
              <MapPin className="w-4 h-4 text-[#0B3D2E] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[11px] text-[#5E736A]">
                  {t.pharmaciesDir.fields.address}
                </div>
                <div className="font-medium text-[#10211B]">
                  {pharmacy.address || pharmacy.district}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 text-[#0B3D2E] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[11px] text-[#5E736A]">
                  {t.pharmaciesDir.fields.phone}
                </div>
                <div className="font-mono font-medium text-[#10211B]">
                  {pharmacy.phone || '—'}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#0B3D2E] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[11px] text-[#5E736A]">
                  {t.pharmaciesDir.fields.email}
                </div>
                <div className="font-medium text-[#1B5E7A] break-all">
                  {pharmacy.email || '—'}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <User className="w-4 h-4 text-[#0B3D2E] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[11px] text-[#5E736A]">
                  {t.pharmaciesDir.fields.contactPerson}
                </div>
                <div className="font-semibold text-[#10211B]">
                  {pharmacy.contactPerson || '—'}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#0B3D2E] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[11px] text-[#5E736A]">
                  {t.pharmaciesDir.fields.workingHours}
                </div>
                <div className="font-mono font-semibold text-[#10211B]">
                  {pharmacy.workingHours || '—'}
                </div>
              </div>
            </div>
          </div>

          {/* Logistics specs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-3 border-t border-[#E6EDE8] text-[12px]">
            <div className="p-2.5 rounded-lg bg-[#F5F9F6]">
              <div className="text-[11px] text-[#5E736A]">
                {t.pharmaciesDir.fields.demand}
              </div>
              <div className="font-mono font-bold text-[#10211B] mt-0.5">
                {pharmacy.demandKg} kg / {pharmacy.demandVolumeL} L
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#F5F9F6]">
              <div className="text-[11px] text-[#5E736A]">
                {t.pharmaciesDir.fields.tempMode}
              </div>
              <div className="font-semibold mt-0.5">
                {pharmacy.requiresCold ? (
                  <span className="text-[#1E6F9F] inline-flex items-center gap-1">
                    <Snowflake className="w-3.5 h-3.5" />
                    2–8 °C
                  </span>
                ) : (
                  <span className="text-[#2F473E]">15–25 °C</span>
                )}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#F5F9F6] col-span-2 sm:col-span-1">
              <div className="text-[11px] text-[#5E736A]">
                {t.pharmaciesDir.fields.coordinates}
              </div>
              <div className="font-mono text-[11.5px] font-medium text-[#10211B] mt-0.5">
                {pharmacy.lat.toFixed(4)}, {pharmacy.lng.toFixed(4)}
              </div>
            </div>
          </div>

          {/* Order history */}
          <div className="pt-3 border-t border-[#E6EDE8]">
            <h3 className="text-[13px] font-bold text-[#10211B] inline-flex items-center gap-1.5 mb-2.5">
              <ClipboardList className="w-4 h-4 text-[#0B3D2E]" />
              {t.pharmaciesDir.orderHistory} ({pharmacyOrders.length})
            </h3>
            {pharmacyOrders.length === 0 ? (
              <div className="rounded-lg bg-[#F8FBF9] border border-[#E2EAE4] px-3 py-4 text-center text-[12.5px] text-[#5E736A]">
                {t.pharmaciesDir.noOrders}
              </div>
            ) : (
              <div className="border border-[#D5E0D9] rounded-lg overflow-hidden">
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead>
                    <tr className="bg-[#EEF4F0] text-[#2F473E] border-b border-[#D5E0D9]">
                      <th className="py-2 px-2.5 font-semibold">{t.orders.cols.id}</th>
                      <th className="py-2 px-2.5 font-semibold">{t.orders.cols.medicine}</th>
                      <th className="py-2 px-2.5 font-semibold text-right">{t.orders.cols.qty}</th>
                      <th className="py-2 px-2.5 font-semibold">{t.orders.cols.status}</th>
                      <th className="py-2 px-2.5 font-semibold text-right">{t.orders.cols.duration}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6EDE8]">
                    {pharmacyOrders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-[#F4F8F5]">
                        <td className="py-2 px-2.5 font-mono font-semibold text-[#0B3D2E] whitespace-nowrap">
                          {ord.code}
                        </td>
                        <td className="py-2 px-2.5 text-[#10211B]">
                          {ord.medicineName}
                        </td>
                        <td className="py-2 px-2.5 font-mono text-right tabular-nums">
                          {ord.quantity}
                        </td>
                        <td className="py-2 px-2.5 whitespace-nowrap">
                          <span
                            className={
                              ord.status === 'completed'
                                ? 'text-[#0B3D2E] font-semibold'
                                : ord.status === 'blocked'
                                  ? 'text-[#A62323] font-semibold'
                                  : ord.status === 'inProgress'
                                    ? 'text-[#1B5E7A] font-semibold'
                                    : 'text-[#435A51]'
                            }
                          >
                            {t.orders.statuses[ord.status]}
                          </span>
                        </td>
                        <td className="py-2 px-2.5 font-mono text-right text-[#5E736A] whitespace-nowrap">
                          {formatSimClock(ord.createdAtSec)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-5 py-3.5 border-t border-[#E5ECE7] bg-[#F8FBF9] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {onViewOnMap && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewOnMap(pharmacy);
                }}
                className="h-9 px-3.5 rounded-lg border border-[#C9D6CE] bg-white text-[#1B5E7A] text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#E7F3FA] cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                {t.pharmaciesDir.viewOnMap}
              </button>
            )}
            {onDelete && (
              confirmDel ? (
                <button
                  type="button"
                  onClick={() => {
                    onDelete(pharmacy.id);
                    onClose();
                  }}
                  className="h-9 px-3.5 rounded-lg bg-[#A62323] text-white text-[12.5px] font-semibold cursor-pointer"
                >
                  {t.crud.confirmDelete}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDel(true)}
                  className="h-9 px-3 rounded-lg border border-[#E3C1C1] bg-white text-[#A62323] text-[12.5px] font-semibold inline-flex items-center gap-1 hover:bg-[#FDF2F2] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t.crud.delete}
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(pharmacy);
                }}
                className="h-9 px-4 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#082F23] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5 text-[#E4BE67]" />
                {t.crud.edit}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-[#C9D6CE] bg-white text-[#10211B] text-[12.5px] font-medium hover:bg-[#EAF2EE] cursor-pointer"
            >
              {t.medicines.card.close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

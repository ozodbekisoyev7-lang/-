import { useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Ban,
  Snowflake,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type {
  Medicine,
  OrderStatus,
  Pharmacy,
  WarehouseOrder,
} from '../types/pharma';
import { daysUntilExpiry, formatSimClock } from '../utils/pharmaLogic';

interface OrdersViewProps {
  t: TranslationDict;
  orders: WarehouseOrder[];
  medicines: Medicine[];
  pharmacies: Pharmacy[];
  onCreateInbound: (medCode: string, qty: number) => void;
  onCreateOutbound: (medCode: string, qty: number, pharmacyId: string) => void;
}

const ORDER_STATUS_CLASS: Record<OrderStatus, string> = {
  queued: 'text-[#435A51] bg-[#EEF4F0] border border-[#C9D6CE] font-semibold',
  scanning: 'text-[#B45309] bg-[#FEF5DC] border border-[#D97706]/50 font-bold',
  assigned: 'text-[#0369A1] bg-[#E0F2FE] border border-[#0284C7]/45 font-semibold',
  inProgress: 'text-[#0369A1] bg-[#E0F2FE] border border-[#0284C7]/45 font-bold',
  completed: 'text-[#15803D] bg-[#E6F7EE] border border-[#16A34A]/45 font-bold',
  blocked: 'text-[#B91C1C] bg-[#FDECEC] border border-[#DC2626]/55 font-bold',
};

export function OrdersView({
  t,
  orders,
  medicines,
  pharmacies,
  onCreateInbound,
  onCreateOutbound,
}: OrdersViewProps) {
  const [filterTab, setFilterTab] = useState<'all' | 'inbound' | 'outbound'>('all');
  const [inCode, setInCode] = useState(medicines[0]?.code ?? '');
  const [inQty, setInQty] = useState(10);

  const [outCode, setOutCode] = useState(medicines[4]?.code ?? medicines[0]?.code ?? '');
  const [outQty, setOutQty] = useState(5);
  const [outPharmacy, setOutPharmacy] = useState(pharmacies[0]?.id ?? '');

  const visibleOrders = orders.filter((o) =>
    filterTab === 'all' ? true : o.type === filterTab,
  );

  const pharmacyMap = new Map(pharmacies.map((p) => [p.id, p]));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-[#10211B]">
          {t.orders.title}
        </h1>
        <p className="text-[13.5px] text-[#435A51]">{t.orders.subtitle}</p>
      </div>

      {/* Create Inbound / Outbound FEFO Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onCreateInbound(inCode, Math.max(1, Number(inQty) || 1));
          }}
          className="girih-light-bg border border-[#D5E0D9] rounded-xl p-4 space-y-3"
        >
          <h2 className="text-[14px] font-bold text-[#10211B] flex items-center gap-2">
            <ArrowDownToLine className="w-4 h-4 text-[#0B3D2E]" />
            {t.orders.createInbound}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_100px] gap-2.5">
            <select
              value={inCode}
              onChange={(e) => setInCode(e.target.value)}
              aria-label={t.orders.selectMedicine}
              className="h-9 px-2.5 text-[13px] bg-white border border-[#C9D6CE] text-[#10211B] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
            >
              {medicines.map((m) => (
                <option key={m.id} value={m.code}>
                  {m.code} — {m.name} ({m.tempRange})
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={100}
              value={inQty}
              onChange={(e) => setInQty(Number(e.target.value))}
              aria-label={t.orders.quantity}
              className="h-9 px-2.5 text-[13px] font-mono tabular-nums bg-white border border-[#C9D6CE] text-[#10211B] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12.5px] font-semibold hover:bg-[#082F23] cursor-pointer transition-colors"
            >
              {t.orders.submitInbound}
            </button>
          </div>
        </form>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onCreateOutbound(outCode, Math.max(1, Number(outQty) || 1), outPharmacy);
          }}
          className="girih-light-bg border border-[#D5E0D9] rounded-xl p-4 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
            <h2 className="text-[14px] font-bold text-[#10211B] flex items-center gap-2">
              <ArrowUpFromLine className="w-4 h-4 text-[#1B5E7A]" />
              {t.orders.createOutbound}
            </h2>
            <span className="text-[11.5px] text-[#5E736A] truncate">
              {t.orders.fefoHint}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_84px] gap-2.5">
            <select
              value={outCode}
              onChange={(e) => setOutCode(e.target.value)}
              aria-label={t.orders.selectMedicine}
              className="h-9 px-2.5 text-[13px] bg-white border border-[#C9D6CE] text-[#10211B] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
            >
              {medicines.map((m) => {
                const exp = daysUntilExpiry(m.expiryDate) < 0;
                return (
                  <option key={m.id} value={m.code}>
                    {m.code} — {m.name} {exp ? `[${t.medicines.statuses.expired}]` : `(${m.expiryDate})`}
                  </option>
                );
              })}
            </select>
            <select
              value={outPharmacy}
              onChange={(e) => setOutPharmacy(e.target.value)}
              aria-label={t.orders.selectPharmacy}
              className="h-9 px-2.5 text-[13px] bg-white border border-[#C9D6CE] text-[#10211B] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
            >
              {pharmacies.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={100}
              value={outQty}
              onChange={(e) => setOutQty(Number(e.target.value))}
              aria-label={t.orders.quantity}
              className="h-9 px-2.5 text-[13px] font-mono tabular-nums bg-white border border-[#C9D6CE] text-[#10211B] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[#1B5E7A] text-white text-[12.5px] font-semibold hover:bg-[#144960] cursor-pointer transition-colors"
            >
              {t.orders.submitOutbound}
            </button>
          </div>
        </form>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-0.5 p-1 bg-[#E6EFE9] border border-[#D5E0D9] rounded-lg w-fit overflow-x-auto max-w-full">
        {(['all', 'inbound', 'outbound'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilterTab(tab)}
            className={`px-3.5 py-1.5 rounded-md text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filterTab === tab
                ? 'bg-[#0B3D2E] text-[#FAF6EB] shadow-xs'
                : 'text-[#435A51] hover:text-[#10211B]'
            }`}
          >
            {tab === 'all'
              ? t.orders.allTab
              : tab === 'inbound'
                ? t.orders.inboundTab
                : t.orders.outboundTab}
          </button>
        ))}
      </div>

      {/* Orders Table */}
      <div className="bg-white border border-[#D5E0D9] rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto custom-scroll">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-[#D5E0D9] bg-[#EEF4F0] text-[12px] font-semibold text-[#2F473E]">
                <th className="py-2.5 px-3">{t.orders.cols.id}</th>
                <th className="py-2.5 px-3">{t.orders.cols.type}</th>
                <th className="py-2.5 px-3">{t.orders.cols.medicine}</th>
                <th className="py-2.5 px-3 text-right">{t.orders.cols.qty}</th>
                <th className="py-2.5 px-3">{t.orders.cols.batch}</th>
                <th className="py-2.5 px-3 text-center">{t.orders.cols.shelf}</th>
                <th className="py-2.5 px-3 text-center">{t.orders.cols.robot}</th>
                <th className="py-2.5 px-3">{t.orders.cols.status}</th>
                <th className="py-2.5 px-3 text-right">{t.orders.cols.duration}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EDE8] text-[13px]">
              {visibleOrders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-[#5E736A]">
                    {t.orders.empty}
                  </td>
                </tr>
              ) : (
                visibleOrders.map((ord) => {
                  const pharmacy = ord.pharmacyId
                    ? pharmacyMap.get(ord.pharmacyId)
                    : undefined;
                  return (
                    <tr key={ord.id} className="hover:bg-[#F4F8F5] transition-colors">
                      <td className="py-2.5 px-3 font-mono text-[12px] text-[#435A51]">
                        {ord.code}
                      </td>
                      <td className="py-2.5 px-3 text-[12.5px] font-semibold whitespace-nowrap">
                        <span
                          className={
                            ord.type === 'inbound' ? 'text-[#0B3D2E]' : 'text-[#1B5E7A]'
                          }
                        >
                          {t.orders.types[ord.type]}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-[#10211B] inline-flex items-center gap-1.5">
                          {ord.medicineName}
                          {ord.requiresCold && (
                            <Snowflake className="w-3.5 h-3.5 text-[#1E6F9F]" />
                          )}
                        </div>
                        {pharmacy && (
                          <div className="text-[11.5px] text-[#5E736A]">
                            → {pharmacy.name}
                          </div>
                        )}
                        {ord.status === 'blocked' && (
                          <div className="text-[11.5px] font-medium text-[#A62323] inline-flex items-center gap-1 mt-0.5">
                            <Ban className="w-3 h-3" />
                            {t.orders.blockedReason}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold tabular-nums text-right text-[#0B3D2E]">
                        {ord.quantity}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[12px] text-[#435A51]">
                        {ord.selectedBatch ?? '—'}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[12px] text-center font-bold text-[#0B3D2E]">
                        {ord.targetShelfId ?? '—'}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[12px] text-center text-[#10211B]">
                        {ord.assignedRobotId ?? '—'}
                      </td>
                      <td className="py-2.5 px-3 text-[11.5px] whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full ${ORDER_STATUS_CLASS[ord.status]}`}>
                          {t.orders.statuses[ord.status]}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11.5px] text-right text-[#5E736A] tabular-nums">
                        {ord.completedAtSec !== undefined
                          ? formatSimClock(ord.completedAtSec)
                          : formatSimClock(ord.createdAtSec)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

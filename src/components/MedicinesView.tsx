import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Ban,
  CalendarClock,
  CheckCircle2,
  Download,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Snowflake,
  Trash2,
  X,
} from 'lucide-react';
import { SHELVES, SIM_TODAY_ISO } from '../data/initialData';
import type { TranslationDict } from '../i18n/translations';
import type {
  Assumptions,
  Medicine,
  MedicineForm,
  StockStatus,
  StorageTemp,
} from '../types/pharma';
import { daysUntilExpiry, getMedicineStatus } from '../utils/pharmaLogic';
import { DataMatrixCode, downloadDataMatrixPng } from './DataMatrixCode';
import { MedicineFormEmblem } from './PharmaVisuals';

interface MedicinesViewProps {
  t: TranslationDict;
  medicines: Medicine[];
  assumptions: Assumptions;
  onQueueInbound: (med: Medicine) => void;
  onQueueOutbound: (med: Medicine) => void;
  onAddMedicine: (data: Omit<Medicine, 'id' | 'tempRange'>) => Medicine;
  onUpdateMedicine: (med: Medicine) => void;
  onDeleteMedicine: (medId: string) => void;
}

const STATUS_STYLE: Record<StockStatus, string> = {
  ok: 'text-[#15803D] font-bold bg-[#E6F7EE] border border-[#16A34A]/45 px-2.5 py-0.5 rounded-full',
  low: 'text-[#B45309] font-bold bg-[#FEF5DC] border border-[#D97706]/50 px-2.5 py-0.5 rounded-full',
  nearExpiry: 'text-[#B45309] font-bold bg-[#FEF5DC] border border-[#D97706]/50 px-2.5 py-0.5 rounded-full',
  expired: 'text-[#B91C1C] font-bold bg-[#FDECEC] border border-[#DC2626]/55 px-2.5 py-0.5 rounded-full',
};

const STATUS_BORDER: Record<StockStatus, string> = {
  ok: 'med-status-ok border-t-[3px] border-t-[#16A34A]',
  low: 'med-status-near border-t-[3px] border-t-[#D97706]',
  nearExpiry: 'med-status-near border-t-[3px] border-t-[#D97706]',
  expired: 'med-status-expired border-t-[3px] border-t-[#DC2626]',
};

const STOCK_BAR_COLOR: Record<StockStatus, string> = {
  ok: '#16A34A',
  low: '#D97706',
  nearExpiry: '#D97706',
  expired: '#DC2626',
};

function StatusIcon({ status }: { status: StockStatus }) {
  if (status === 'expired') return <Ban className="w-3.5 h-3.5 shrink-0" />;
  if (status === 'nearExpiry') return <CalendarClock className="w-3.5 h-3.5 shrink-0" />;
  if (status === 'low') return <AlertTriangle className="w-3.5 h-3.5 shrink-0" />;
  return <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />;
}

interface MedFormState {
  code: string;
  name: string;
  form: MedicineForm;
  batch: string;
  expiryDate: string;
  storageTemp: StorageTemp;
  quantity: number;
  minStock: number;
  boxWeightKg: number;
  boxVolumeL: number;
  shelfId: string;
  ageRestriction: string;
  pregnancyWarning: string;
}

function emptyMedForm(): MedFormState {
  return {
    code: `UZ-${Math.floor(1030 + Math.random() * 8900)}`,
    name: '',
    form: 'tablet',
    batch: `SR-${new Date().getFullYear().toString().slice(-2)}01`,
    expiryDate: '2028-06-30',
    storageTemp: 'ambient',
    quantity: 30,
    minStock: 15,
    boxWeightKg: 1.2,
    boxVolumeL: 2.0,
    shelfId: 'A1',
    ageRestriction: '12+ yosh',
    pregnancyWarning: 'Shifokor maslahati bilan',
  };
}

export function MedicinesView({
  t,
  medicines,
  assumptions,
  onQueueInbound,
  onQueueOutbound,
  onAddMedicine,
  onUpdateMedicine,
  onDeleteMedicine,
}: MedicinesViewProps) {
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [search, setSearch] = useState('');
  const [formFilter, setFormFilter] = useState<MedicineForm | 'all'>('all');
  const [tempFilter, setTempFilter] = useState<StorageTemp | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<StockStatus | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add / Edit modal state
  const [editingMed, setEditingMed] = useState<Medicine | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<MedFormState>(emptyMedForm);

  const selected = selectedId ? medicines.find((m) => m.id === selectedId) ?? null : null;

  const openAdd = () => {
    setEditingMed(null);
    setForm(emptyMedForm());
    setFormOpen(true);
  };

  const openEdit = (med: Medicine) => {
    setEditingMed(med);
    setForm({
      code: med.code,
      name: med.name,
      form: med.form,
      batch: med.batch,
      expiryDate: med.expiryDate,
      storageTemp: med.storageTemp,
      quantity: med.quantity,
      minStock: med.minStock,
      boxWeightKg: med.boxWeightKg,
      boxVolumeL: med.boxVolumeL,
      shelfId: med.shelfId,
      ageRestriction: med.ageRestriction,
      pregnancyWarning: med.pregnancyWarning,
    });
    setSelectedId(null);
    setConfirmDeleteId(null);
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) return;
    const validShelf =
      SHELVES.find((s) => s.id === form.shelfId && s.zone === form.storageTemp)?.id ??
      SHELVES.find((s) => s.zone === form.storageTemp)?.id ??
      'A1';

    if (editingMed) {
      onUpdateMedicine({
        ...editingMed,
        ...form,
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        batch: form.batch.trim() || editingMed.batch,
        expiryDate: form.expiryDate || SIM_TODAY_ISO,
        shelfId: validShelf,
        quantity: Math.max(0, Number(form.quantity) || 0),
        minStock: Math.max(1, Number(form.minStock) || 1),
        boxWeightKg: Math.max(0.1, Number(form.boxWeightKg) || 1),
        boxVolumeL: Math.max(0.1, Number(form.boxVolumeL) || 1),
      });
    } else {
      onAddMedicine({
        ...form,
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        batch: form.batch.trim() || `SR-${Date.now().toString().slice(-4)}`,
        expiryDate: form.expiryDate || SIM_TODAY_ISO,
        shelfId: validShelf,
        quantity: Math.max(0, Number(form.quantity) || 0),
        minStock: Math.max(1, Number(form.minStock) || 1),
        boxWeightKg: Math.max(0.1, Number(form.boxWeightKg) || 1),
        boxVolumeL: Math.max(0.1, Number(form.boxVolumeL) || 1),
      });
    }
    setFormOpen(false);
    setEditingMed(null);
  };

  const enriched = useMemo(
    () =>
      medicines.map((med) => ({
        med,
        daysLeft: daysUntilExpiry(med.expiryDate),
        status: getMedicineStatus(
          med,
          assumptions.nearExpiryDays,
          assumptions.lowStockThreshold,
        ),
      })),
    [medicines, assumptions.nearExpiryDays, assumptions.lowStockThreshold],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter(({ med, status }) => {
      if (formFilter !== 'all' && med.form !== formFilter) return false;
      if (tempFilter !== 'all' && med.storageTemp !== tempFilter) return false;
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        med.code.toLowerCase().includes(q) ||
        med.name.toLowerCase().includes(q) ||
        med.batch.toLowerCase().includes(q) ||
        med.shelfId.toLowerCase().includes(q)
      );
    });
  }, [enriched, search, formFilter, tempFilter, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#10211B]">
            {t.medicines.title} ({medicines.length})
          </h1>
          <p className="text-[13.5px] text-[#435A51]">{t.medicines.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={openAdd}
            className="h-9 px-3.5 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#082F23] cursor-pointer whitespace-nowrap transition-colors"
          >
            <Plus className="w-4 h-4 text-[#E4BE67]" />
            {t.crud.addMedicine}
          </button>

          {/* View Mode Switcher: Cards | Table */}
          <div
            className="flex items-center gap-0.5 p-1 bg-[#E6EFE9] border border-[#D5E0D9] rounded-lg"
            role="group"
            aria-label={t.medicines.card.details}
          >
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              aria-pressed={viewMode === 'cards'}
              aria-label={t.medicines.card.details}
              title={t.medicines.card.details}
              className={`h-7 px-2.5 rounded-md inline-flex items-center transition-colors cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-[#0B3D2E] text-[#FAF6EB] shadow-xs'
                  : 'text-[#435A51] hover:text-[#10211B]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              aria-label={t.medicines.cols.name}
              title={t.medicines.cols.name}
              className={`h-7 px-2.5 rounded-md inline-flex items-center transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#0B3D2E] text-[#FAF6EB] shadow-xs'
                  : 'text-[#435A51] hover:text-[#10211B]'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-[#D5E0D9] rounded-xl p-3 flex flex-col md:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#5E736A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.medicines.searchPlaceholder}
            className="w-full h-9 pl-9 pr-3 text-[13px] bg-[#F5F9F6] border border-[#D5E0D9] rounded-lg text-[#10211B] placeholder:text-[#6B8077] focus-visible:outline-none focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#C6922B]"
          />
        </div>

        <select
          value={formFilter}
          onChange={(e) => setFormFilter(e.target.value as MedicineForm | 'all')}
          className="h-9 px-3 text-[13px] bg-white border border-[#C9D6CE] text-[#10211B] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
        >
          <option value="all">{t.medicines.allForms}</option>
          <option value="tablet">{t.medicines.forms.tablet}</option>
          <option value="capsule">{t.medicines.forms.capsule}</option>
          <option value="ampoule">{t.medicines.forms.ampoule}</option>
          <option value="syrup">{t.medicines.forms.syrup}</option>
        </select>

        <select
          value={tempFilter}
          onChange={(e) => setTempFilter(e.target.value as StorageTemp | 'all')}
          className="h-9 px-3 text-[13px] bg-white border border-[#C9D6CE] text-[#10211B] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
        >
          <option value="all">{t.medicines.allTemps}</option>
          <option value="cold">{t.medicines.temps.cold}</option>
          <option value="ambient">{t.medicines.temps.ambient}</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StockStatus | 'all')}
          className="h-9 px-3 text-[13px] bg-white border border-[#C9D6CE] text-[#10211B] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
        >
          <option value="all">{t.medicines.allStatuses}</option>
          <option value="ok">{t.medicines.statuses.ok}</option>
          <option value="nearExpiry">{t.medicines.statuses.nearExpiry}</option>
          <option value="low">{t.medicines.statuses.low}</option>
          <option value="expired">{t.medicines.statuses.expired}</option>
        </select>
      </div>

      {/* Cards Grid View */}
      {viewMode === 'cards' ? (
        filtered.length === 0 ? (
          <div className="bg-white border border-[#D5E0D9] rounded-xl py-12 text-center text-[13.5px] text-[#5E736A]">
            {t.medicines.searchPlaceholder}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {filtered.map(({ med, status, daysLeft }) => {
              const isCold = med.storageTemp === 'cold';
              const stockRatio = Math.min(100, Math.round((med.quantity / Math.max(60, med.minStock * 4)) * 100));
              return (
                <div
                  key={med.id}
                  className={`group bg-white border rounded-2xl p-4 flex flex-col justify-between gap-3 ${STATUS_BORDER[status]}`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteId(null);
                      setSelectedId(med.id);
                    }}
                    className="text-left flex flex-col gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B] rounded-lg"
                  >
                    <div className="flex items-start gap-3">
                      <MedicineFormEmblem form={med.form} cold={isCold} size="lg" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#5E736A]">
                          <span className="truncate font-medium">
                            {t.medicines.forms[med.form]}
                          </span>
                          <span
                            className={`font-mono font-bold shrink-0 ${
                              isCold ? 'text-[#1E6F9F]' : 'text-[#0B3D2E]'
                            }`}
                          >
                            {med.shelfId}
                          </span>
                        </div>
                        <h2 className="text-[16px] font-bold text-[#10211B] leading-snug mt-0.5 line-clamp-2">
                          {med.name}
                        </h2>
                        <p className="font-mono text-[11.5px] text-[#5E736A] mt-0.5 truncate">
                          {med.code} · {med.batch}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#E6EEE8] space-y-2.5">
                      <div className="flex items-end justify-between gap-3">
                        <div>
                          <span className="block text-[11px] text-[#5E736A]">
                            {t.medicines.cols.expiry}
                          </span>
                          <span
                            className={`font-mono text-[13px] font-bold tabular-nums ${
                              daysLeft < 0
                                ? 'text-[#B91C1C]'
                                : daysLeft <= assumptions.nearExpiryDays
                                  ? 'text-[#B45309]'
                                  : 'text-[#15803D]'
                            }`}
                          >
                            {med.expiryDate}
                          </span>
                        </div>

                        <div className="text-right">
                          <span className="block text-[11px] text-[#5E736A]">
                            {t.medicines.cols.qty}
                          </span>
                          <span className="font-mono text-[19px] font-bold leading-none tabular-nums text-[#0B3D2E]">
                            {med.quantity}
                          </span>
                        </div>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-[#E6EFE9] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{
                            width: `${Math.max(4, stockRatio)}%`,
                            backgroundColor: STOCK_BAR_COLOR[status],
                          }}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[11.5px]">
                        <span
                          className={
                            isCold
                              ? 'text-[#1E6F9F] font-semibold inline-flex items-center gap-1 whitespace-nowrap'
                              : 'text-[#435A51] whitespace-nowrap'
                          }
                        >
                          {isCold && <Snowflake className="w-3.5 h-3.5" />}
                          {med.tempRange}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 whitespace-nowrap text-[11px] ${STATUS_STYLE[status]}`}
                        >
                          <StatusIcon status={status} />
                          {t.medicines.statuses[status]}
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card quick Edit / Delete */}
                  <div className="pt-2 border-t border-[#EDF3EF] flex items-center justify-end gap-2 text-[11.5px]">
                    <button
                      type="button"
                      onClick={() => openEdit(med)}
                      className="inline-flex items-center gap-1 font-semibold text-[#0B3D2E] hover:underline cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      {t.crud.edit}
                    </button>
                    <span className="text-[#C9D6CE]" aria-hidden="true">·</span>
                    {confirmDeleteId === med.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteMedicine(med.id);
                          setConfirmDeleteId(null);
                        }}
                        className="font-bold text-[#A62323] underline cursor-pointer"
                      >
                        {t.crud.confirmDelete}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(med.id)}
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
        )
      ) : (
        /* Responsive Table View */
        <div className="bg-white border border-[#D5E0D9] rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto custom-scroll">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="border-b border-[#D5E0D9] bg-[#EEF4F0] text-[12px] font-semibold text-[#2F473E]">
                  <th className="py-2.5 px-3">{t.medicines.cols.code}</th>
                  <th className="py-2.5 px-3">{t.medicines.cols.name}</th>
                  <th className="py-2.5 px-3">{t.medicines.cols.form}</th>
                  <th className="py-2.5 px-3">{t.medicines.cols.batch}</th>
                  <th className="py-2.5 px-3">{t.medicines.cols.expiry}</th>
                  <th className="py-2.5 px-3">{t.medicines.cols.temp}</th>
                  <th className="py-2.5 px-3 text-right">{t.medicines.cols.qty}</th>
                  <th className="py-2.5 px-3 text-center">{t.medicines.cols.shelf}</th>
                  <th className="py-2.5 px-3">{t.medicines.cols.status}</th>
                  <th className="py-2.5 px-3 text-right">{t.crud.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EDE8] text-[13px]">
                {filtered.map(({ med, status }) => (
                  <tr
                    key={med.id}
                    className="hover:bg-[#F4F8F5] transition-colors"
                  >
                    <td
                      onClick={() => setSelectedId(med.id)}
                      className="py-2.5 px-3 font-mono text-[12px] text-[#435A51] cursor-pointer"
                    >
                      {med.code}
                    </td>
                    <td
                      onClick={() => setSelectedId(med.id)}
                      className="py-2.5 px-3 font-semibold text-[#10211B] cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <MedicineFormEmblem
                          form={med.form}
                          cold={med.storageTemp === 'cold'}
                          size="sm"
                        />
                        <span>{med.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-[#435A51]">
                      {t.medicines.forms[med.form]}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[12px] text-[#435A51]">
                      {med.batch}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[12px] tabular-nums text-[#10211B]">
                      {med.expiryDate}
                    </td>
                    <td className="py-2.5 px-3 text-[12px] whitespace-nowrap">
                      <span
                        className={
                          med.storageTemp === 'cold'
                            ? 'text-[#1E6F9F] font-semibold inline-flex items-center gap-1'
                            : 'text-[#435A51]'
                        }
                      >
                        {med.storageTemp === 'cold' && (
                          <Snowflake className="w-3.5 h-3.5" />
                        )}
                        {med.tempRange}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[13px] font-semibold tabular-nums text-right text-[#0B3D2E]">
                      {med.quantity}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[12px] font-bold text-center text-[#0B3D2E]">
                      {med.shelfId}
                    </td>
                    <td className="py-2.5 px-3 text-[11.5px] whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 ${STATUS_STYLE[status]}`}>
                        <StatusIcon status={status} />
                        {t.medicines.statuses[status]}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2 text-[12px]">
                        <button
                          type="button"
                          onClick={() => openEdit(med)}
                          className="text-[#0B3D2E] hover:underline font-semibold cursor-pointer"
                          aria-label={t.crud.edit}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === med.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteMedicine(med.id);
                              setConfirmDeleteId(null);
                            }}
                            className="text-[#A62323] font-bold underline cursor-pointer"
                          >
                            {t.crud.confirmDelete}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(med.id)}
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
      )}

      {/* Medicine Detail Modal with real DataMatrix */}
      {selected && (() => {
        const status = getMedicineStatus(
          selected,
          assumptions.nearExpiryDays,
          assumptions.lowStockThreshold,
        );
        const daysLeft = daysUntilExpiry(selected.expiryDate);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#082F23]/50 backdrop-blur-[2px] p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setSelectedId(null)}
          >
            <div
              className="w-full max-w-lg bg-white rounded-xl border border-[#C9D6CE] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="girih-header-bg px-5 py-4 flex items-start justify-between gap-3 text-white">
                <div className="flex items-start gap-3">
                  <MedicineFormEmblem
                    form={selected.form}
                    cold={selected.storageTemp === 'cold'}
                    size="lg"
                  />
                  <div>
                    <div className="text-[11.5px] font-mono text-[#E4BE67] mb-0.5">
                      {selected.code} · {selected.batch}
                    </div>
                    <h2 className="text-[19px] font-bold text-[#FAF6EB] leading-snug">
                      {selected.name}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#C7DDD4] hover:text-white hover:bg-[#145440] cursor-pointer shrink-0"
                  aria-label={t.medicines.card.close}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="h-[2px] girih-band-strip" aria-hidden="true" />

              <div className="p-5 overflow-y-auto custom-scroll space-y-4">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E5ECE7]">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-2.5 text-[12.5px] flex-1">
                    <div>
                      <span className="text-[#5E736A] block text-[11px]">{t.medicines.cols.form}</span>
                      <span className="font-semibold text-[#10211B]">{t.medicines.forms[selected.form]}</span>
                    </div>
                    <div>
                      <span className="text-[#5E736A] block text-[11px]">{t.medicines.cols.temp}</span>
                      <span
                        className={`font-semibold ${
                          selected.storageTemp === 'cold' ? 'text-[#1E6F9F]' : 'text-[#10211B]'
                        }`}
                      >
                        {selected.tempRange}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#5E736A] block text-[11px]">{t.medicines.cols.shelf}</span>
                      <span className="font-mono font-bold text-[#0B3D2E]">{selected.shelfId}</span>
                    </div>
                    <div>
                      <span className="text-[#5E736A] block text-[11px]">{t.medicines.cols.expiry}</span>
                      <span className={`font-mono font-semibold tabular-nums ${daysLeft < 0 ? 'text-[#A62323]' : 'text-[#10211B]'}`}>
                        {selected.expiryDate} ({daysLeft}d)
                      </span>
                    </div>
                    <div>
                      <span className="text-[#5E736A] block text-[11px]">{t.medicines.card.weight} / {t.medicines.card.volume}</span>
                      <span className="font-mono text-[#10211B] tabular-nums">{selected.boxWeightKg} kg · {selected.boxVolumeL} L</span>
                    </div>
                    <div>
                      <span className="text-[#5E736A] block text-[11px]">{t.medicines.cols.qty} / {t.medicines.card.minStock}</span>
                      <span className="font-mono font-bold text-[#0B3D2E] tabular-nums">{selected.quantity} / {selected.minStock}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <DataMatrixCode value={selected.code} size={78} scale={3} />
                    <button
                      type="button"
                      onClick={() => downloadDataMatrixPng(selected.code)}
                      className="text-[11px] font-semibold text-[#0B3D2E] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      PNG
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5 text-[13px]">
                  <div className="p-3 rounded-lg bg-[#FBF4E3] border border-[#E6CFA0] flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-[#A66A08] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#7D560D] text-[12px]">
                        {t.medicines.card.ageRestriction}
                      </p>
                      <p className="text-[#5C3F09] mt-0.5">{selected.ageRestriction}</p>
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#FCECEC] border border-[#E5B8B8] flex items-start gap-2.5">
                    <ShieldAlert className="w-4 h-4 text-[#A62323] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#8E1C1C] text-[12px]">
                        {t.medicines.card.pregnancyWarning}
                      </p>
                      <p className="text-[#6B1D1D] mt-0.5">{selected.pregnancyWarning}</p>
                    </div>
                  </div>
                </div>

                {status === 'expired' && (
                  <p className="text-[12.5px] font-semibold text-[#A62323] inline-flex items-center gap-1.5">
                    <Ban className="w-4 h-4" />
                    {t.medicines.card.blockedExpired}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3.5 border-t border-[#E5ECE7]">
                  <button
                    type="button"
                    onClick={() => openEdit(selected)}
                    className="h-9 px-3 rounded-lg border border-[#C9D6CE] bg-white text-[12.5px] font-semibold text-[#10211B] inline-flex items-center gap-1.5 hover:bg-[#EAF2EE] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[#0B3D2E]" />
                    {t.crud.edit}
                  </button>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onQueueInbound(selected);
                        setSelectedId(null);
                      }}
                      className="h-9 px-4 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#082F23] cursor-pointer transition-colors"
                    >
                      <ArrowDownToLine className="w-3.5 h-3.5 text-[#E4BE67]" />
                      {t.medicines.card.queueInbound}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onQueueOutbound(selected);
                        setSelectedId(null);
                      }}
                      className="h-9 px-4 rounded-lg bg-[#1B5E7A] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#144960] cursor-pointer transition-colors"
                    >
                      <ArrowUpFromLine className="w-3.5 h-3.5" />
                      {t.medicines.card.queueOutbound}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Add / Edit Medicine Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#082F23]/55 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setFormOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-white rounded-xl border border-[#C9D6CE] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
          >
            <div className="girih-header-bg px-5 py-3.5 text-white flex items-center justify-between gap-3">
              <h2 className="text-[16px] font-bold text-[#FAF6EB]">
                {editingMed ? t.crud.editMedicine : t.crud.addMedicine}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#C7DDD4] hover:text-white hover:bg-[#145440] cursor-pointer"
                aria-label={t.crud.cancel}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="h-[2px] girih-band-strip" aria-hidden="true" />

            <div className="p-5 overflow-y-auto custom-scroll grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.code} *</span>
                <input
                  required
                  type="text"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.name} *</span>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.form}</span>
                <select
                  value={form.form}
                  onChange={(e) => setForm({ ...form, form: e.target.value as MedicineForm })}
                  className="w-full h-9 px-2.5 bg-white border border-[#C9D6CE] rounded-lg"
                >
                  <option value="tablet">{t.medicines.forms.tablet}</option>
                  <option value="capsule">{t.medicines.forms.capsule}</option>
                  <option value="ampoule">{t.medicines.forms.ampoule}</option>
                  <option value="syrup">{t.medicines.forms.syrup}</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.storageTemp}</span>
                <select
                  value={form.storageTemp}
                  onChange={(e) => {
                    const next = e.target.value as StorageTemp;
                    const s = SHELVES.find((sh) => sh.zone === next);
                    setForm({ ...form, storageTemp: next, shelfId: s?.id ?? form.shelfId });
                  }}
                  className="w-full h-9 px-2.5 bg-white border border-[#C9D6CE] rounded-lg"
                >
                  <option value="ambient">{t.medicines.temps.ambient}</option>
                  <option value="cold">{t.medicines.temps.cold}</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.batch}</span>
                <input
                  type="text"
                  value={form.batch}
                  onChange={(e) => setForm({ ...form, batch: e.target.value })}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.expiryDate}</span>
                <input
                  type="date"
                  value={form.expiryDate}
                  onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.quantity}</span>
                <input
                  type="number"
                  min={0}
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.minStock}</span>
                <input
                  type="number"
                  min={1}
                  value={form.minStock}
                  onChange={(e) => setForm({ ...form, minStock: Number(e.target.value) })}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.boxWeightKg}</span>
                <input
                  type="number"
                  step="0.1"
                  min={0.1}
                  value={form.boxWeightKg}
                  onChange={(e) => setForm({ ...form, boxWeightKg: Number(e.target.value) })}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.boxVolumeL}</span>
                <input
                  type="number"
                  step="0.1"
                  min={0.1}
                  value={form.boxVolumeL}
                  onChange={(e) => setForm({ ...form, boxVolumeL: Number(e.target.value) })}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.shelfId}</span>
                <select
                  value={form.shelfId}
                  onChange={(e) => setForm({ ...form, shelfId: e.target.value })}
                  className="w-full h-9 px-2.5 font-mono bg-white border border-[#C9D6CE] rounded-lg"
                >
                  {SHELVES.filter((s) => s.zone === form.storageTemp).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.id} ({s.zone === 'cold' ? '2–8 °C' : '15–25 °C'})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.ageRestriction}</span>
                <input
                  type="text"
                  value={form.ageRestriction}
                  onChange={(e) => setForm({ ...form, ageRestriction: e.target.value })}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.pregnancyWarning}</span>
                <input
                  type="text"
                  value={form.pregnancyWarning}
                  onChange={(e) => setForm({ ...form, pregnancyWarning: e.target.value })}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>
            </div>

            <div className="px-5 py-3.5 border-t border-[#E5ECE7] bg-[#F8FBF9] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="h-9 px-4 rounded-lg border border-[#C9D6CE] bg-white text-[12.5px] font-medium text-[#10211B] hover:bg-[#EAF2EE] cursor-pointer"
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

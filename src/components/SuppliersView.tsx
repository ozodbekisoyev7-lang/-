import { useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Pill,
  Plus,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { SIM_TODAY_ISO } from '../data/initialData';
import type { TranslationDict } from '../i18n/translations';
import type { Medicine, Supplier } from '../types/pharma';

interface SuppliersViewProps {
  t: TranslationDict;
  suppliers: Supplier[];
  medicines: Medicine[];
  onAddSupplier: (data: Omit<Supplier, 'id'>) => void;
  onUpdateSupplier: (supplier: Supplier) => void;
  onDeleteSupplier: (supplierId: string) => void;
}

interface SupplierFormState {
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  medicinesText: string;
  lastDeliveryDate: string;
}

function emptySupplierForm(): SupplierFormState {
  return {
    companyName: '',
    contactPerson: '',
    phone: '+998 71 ',
    email: '',
    address: 'Toshkent sh., ',
    medicinesText: '',
    lastDeliveryDate: SIM_TODAY_ISO,
  };
}

export function SuppliersView({
  t,
  suppliers,
  medicines,
  onAddSupplier,
  onUpdateSupplier,
  onDeleteSupplier,
}: SuppliersViewProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [form, setForm] = useState<SupplierFormState>(emptySupplierForm);
  const [confirmDelId, setConfirmDelId] = useState<string | null>(null);

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter(
      (s) =>
        s.companyName.toLowerCase().includes(q) ||
        s.contactPerson.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q) ||
        s.medicinesSupplied.some((m) => m.toLowerCase().includes(q)),
    );
  }, [suppliers, search]);

  const recentCount = useMemo(() => {
    const monthPrefix = SIM_TODAY_ISO.slice(0, 7);
    return suppliers.filter((s) => s.lastDeliveryDate.startsWith(monthPrefix)).length;
  }, [suppliers]);

  const medicineSuggestions = useMemo(
    () => Array.from(new Set(medicines.map((m) => m.name))).sort(),
    [medicines],
  );

  const openAdd = () => {
    setEditingSupplier(null);
    setForm(emptySupplierForm());
    setModalOpen(true);
  };

  const openEdit = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setForm({
      companyName: supplier.companyName,
      contactPerson: supplier.contactPerson,
      phone: supplier.phone,
      email: supplier.email,
      address: supplier.address,
      medicinesText: supplier.medicinesSupplied.join(', '),
      lastDeliveryDate: supplier.lastDeliveryDate,
    });
    setModalOpen(true);
  };

  const appendSuggestedMedicine = (medName: string) => {
    const existing = form.medicinesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (existing.some((x) => x.toLowerCase() === medName.toLowerCase())) return;
    setForm((prev) => ({
      ...prev,
      medicinesText: [...existing, medName].join(', '),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.companyName.trim()) return;
    const medicinesSupplied = form.medicinesText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    const payload: Omit<Supplier, 'id'> = {
      companyName: form.companyName.trim(),
      contactPerson: form.contactPerson.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      medicinesSupplied,
      lastDeliveryDate: form.lastDeliveryDate || SIM_TODAY_ISO,
    };

    if (editingSupplier) {
      onUpdateSupplier({ ...editingSupplier, ...payload });
    } else {
      onAddSupplier(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#10211B]">
            {t.suppliers.title}
          </h1>
          <p className="text-[13.5px] text-[#435A51]">
            {t.suppliers.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="h-9 px-4 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#082F23] cursor-pointer whitespace-nowrap self-start sm:self-auto transition-colors"
        >
          <Plus className="w-4 h-4 text-[#E4BE67]" />
          {t.suppliers.addBtn}
        </button>
      </div>

      {/* Subtle summary strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-[#D5E0D9] rounded-xl px-4 py-3 flex items-center justify-between">
          <span className="text-[12.5px] text-[#435A51] font-medium">
            {t.suppliers.stats.total}
          </span>
          <span className="text-[20px] font-bold font-mono tabular-nums text-[#0B3D2E]">
            {suppliers.length}
          </span>
        </div>
        <div className="bg-white border border-[#D5E0D9] rounded-xl px-4 py-3 flex items-center justify-between">
          <span className="text-[12.5px] text-[#435A51] font-medium">
            {t.suppliers.stats.coldCapable}
          </span>
          <span className="text-[20px] font-bold font-mono tabular-nums text-[#1B5E7A]">
            {suppliers.filter((s) => s.phone.trim() || s.email.trim()).length}
          </span>
        </div>
        <div className="bg-white border border-[#D5E0D9] rounded-xl px-4 py-3 flex items-center justify-between">
          <span className="text-[12.5px] text-[#435A51] font-medium">
            {t.suppliers.stats.recentDeliveries}
          </span>
          <span className="text-[20px] font-bold font-mono tabular-nums text-[#9A6D14]">
            {recentCount}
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
            placeholder={t.suppliers.searchPlaceholder}
            className="w-full h-9 pl-9 pr-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg text-[13px] text-[#10211B] placeholder:text-[#6B8077] focus:outline-none focus:ring-2 focus:ring-[#C6922B]/60 focus:border-[#0B3D2E]"
          />
        </div>
        <span className="text-[12px] text-[#5E736A]">
          {t.suppliers.fictionalNote}
        </span>
      </div>

      {/* Suppliers cards grid */}
      {filteredSuppliers.length === 0 ? (
        <div className="bg-white border border-[#D5E0D9] rounded-xl py-12 px-4 text-center text-[13.5px] text-[#5E736A]">
          {suppliers.length === 0 ? t.suppliers.empty : t.suppliers.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredSuppliers.map((supplier) => (
            <article
              key={supplier.id}
              className="bg-white border border-[#D5E0D9] rounded-xl overflow-hidden shadow-xs hover:border-[#0B3D2E]/40 transition-colors flex flex-col"
            >
              <div className="px-4 py-3 bg-[#F8FBF9] border-b border-[#E2EAE4] flex items-start justify-between gap-3">
                <div className="min-w-0 flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#0B3D2E] text-[#E4BE67] flex items-center justify-center shrink-0">
                    <Building2 className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-bold text-[#10211B] truncate">
                      {supplier.companyName}
                    </h2>
                    <p className="text-[12px] text-[#435A51] inline-flex items-center gap-1.5 mt-0.5">
                      <Calendar className="w-3.5 h-3.5 text-[#9A6D14] shrink-0" />
                      <span>{t.suppliers.cols.lastDelivery}:</span>
                      <span className="font-mono font-semibold text-[#10211B]">
                        {supplier.lastDeliveryDate}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(supplier)}
                    className="h-8 px-2.5 rounded-lg border border-[#C9D6CE] bg-white text-[#0B3D2E] text-[12px] font-semibold inline-flex items-center gap-1 hover:bg-[#EAF2EE] cursor-pointer"
                    aria-label={t.crud.edit}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{t.crud.edit}</span>
                  </button>
                  {confirmDelId === supplier.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteSupplier(supplier.id);
                        setConfirmDelId(null);
                      }}
                      className="h-8 px-2.5 rounded-lg bg-[#A62323] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      {t.crud.confirmDelete}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelId(supplier.id)}
                      className="h-8 w-8 rounded-lg border border-[#E3C1C1] bg-white text-[#A62323] inline-flex items-center justify-center hover:bg-[#FDF2F2] cursor-pointer"
                      aria-label={t.crud.delete}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="p-4 space-y-3 text-[13px] flex-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="flex items-start gap-2 text-[#2F473E]">
                    <User className="w-4 h-4 text-[#0B3D2E] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#5E736A]">
                        {t.suppliers.cols.contact}
                      </div>
                      <div className="font-semibold text-[#10211B] break-words">
                        {supplier.contactPerson || '—'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 text-[#2F473E]">
                    <Phone className="w-4 h-4 text-[#0B3D2E] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#5E736A]">
                        {t.suppliers.cols.phone}
                      </div>
                      <div className="font-mono font-medium text-[#10211B] break-words">
                        {supplier.phone || '—'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 text-[#2F473E]">
                    <Mail className="w-4 h-4 text-[#0B3D2E] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#5E736A]">
                        {t.suppliers.cols.email}
                      </div>
                      <div className="font-medium text-[#1B5E7A] break-all">
                        {supplier.email || '—'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 text-[#2F473E]">
                    <MapPin className="w-4 h-4 text-[#0B3D2E] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#5E736A]">
                        {t.suppliers.cols.address}
                      </div>
                      <div className="text-[#10211B] break-words">
                        {supplier.address || '—'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[#E6EDE8]">
                  <div className="text-[11.5px] font-semibold text-[#435A51] inline-flex items-center gap-1.5 mb-2">
                    <Pill className="w-3.5 h-3.5 text-[#0B3D2E]" />
                    {t.suppliers.cols.medicines} ({supplier.medicinesSupplied.length})
                  </div>
                  {supplier.medicinesSupplied.length === 0 ? (
                    <p className="text-[12px] text-[#6B8077]">—</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {supplier.medicinesSupplied.map((med, idx) => (
                        <span
                          key={`${supplier.id}-${idx}`}
                          className="px-2 py-0.5 rounded-md bg-[#EEF4F0] border border-[#D5E0D9] text-[12px] text-[#10211B] font-medium"
                        >
                          {med}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Supplier Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#082F23]/55 backdrop-blur-[2px] p-4"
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
                {editingSupplier ? t.suppliers.editTitle : t.suppliers.addTitle}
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
                <span className="font-medium text-[#2F473E]">
                  {t.suppliers.fields.companyName} *
                </span>
                <input
                  required
                  type="text"
                  value={form.companyName}
                  onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">
                  {t.suppliers.fields.contactPerson} *
                </span>
                <input
                  required
                  type="text"
                  value={form.contactPerson}
                  onChange={(e) => setForm((f) => ({ ...f, contactPerson: e.target.value }))}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">
                  {t.suppliers.fields.phone} *
                </span>
                <input
                  required
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">
                  {t.suppliers.fields.email}
                </span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">
                  {t.suppliers.fields.lastDeliveryDate} *
                </span>
                <input
                  required
                  type="date"
                  value={form.lastDeliveryDate}
                  onChange={(e) => setForm((f) => ({ ...f, lastDeliveryDate: e.target.value }))}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#2F473E]">
                  {t.suppliers.fields.address} *
                </span>
                <input
                  required
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#2F473E]">
                  {t.suppliers.fields.medicinesSupplied}
                </span>
                <textarea
                  rows={3}
                  value={form.medicinesText}
                  onChange={(e) => setForm((f) => ({ ...f, medicinesText: e.target.value }))}
                  placeholder={t.suppliers.fields.medicinesHint}
                  className="w-full px-3 py-2 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg resize-y"
                />
                <span className="block text-[11px] text-[#5E736A]">
                  {t.suppliers.fields.medicinesHint}
                </span>
              </label>

              {medicineSuggestions.length > 0 && (
                <div className="sm:col-span-2 flex flex-wrap gap-1.5 pt-0.5">
                  {medicineSuggestions.slice(0, 10).map((medName) => (
                    <button
                      key={medName}
                      type="button"
                      onClick={() => appendSuggestedMedicine(medName)}
                      className="px-2 py-0.5 rounded-md border border-[#C9D6CE] bg-white hover:bg-[#EAF2EE] text-[11px] text-[#2F473E] cursor-pointer"
                    >
                      + {medName}
                    </button>
                  ))}
                </div>
              )}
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

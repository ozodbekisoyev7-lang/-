import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { SIM_TODAY_ISO } from '../data/initialData';
import type { TranslationDict } from '../i18n/translations';
import type {
  Assumptions,
  Lang,
  Medicine,
  NavSection,
  Pharmacy,
  RouteTrip,
  Supplier,
  Vehicle,
  WarehouseLocation,
  WarehouseOrder,
} from '../types/pharma';
import {
  daysUntilExpiry,
  formatSimClock,
  getMedicineStatus,
} from '../utils/pharmaLogic';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  error?: boolean;
  streaming?: boolean;
}

interface AiAssistantDrawerProps {
  t: TranslationDict;
  lang: Lang;
  section: NavSection;
  simTimeSec: number;
  warehouse: WarehouseLocation;
  medicines: Medicine[];
  orders: WarehouseOrder[];
  pharmacies: Pharmacy[];
  suppliers: Supplier[];
  vehicles: Vehicle[];
  trips: RouteTrip[];
  assumptions: Assumptions;
}

/** Normalize punctuation & apostrophes for quick FAQ matching */
function normalizeQuery(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’`ʻʼ']/g, "'")
    .replace(/[?!.,;:()—–-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Instant zero-latency answers for common conceptual & how-to questions */
function getInstantFaqReply(question: string, lang: Lang): string | null {
  const q = normalizeQuery(question);
  if (!q || q.length > 68) return null;

  // Exclude live-data questions that also mention FEFO / OSRM / cold chain
  const asksLiveData =
    /qaysi|nechta|qancha|bugun|hozir|royxat|ro'yxat|qoldiq|muddati|narx|xarajat|какие|сколько|сегодня|сейчас|остат|просроч|список|which|how many|today|stock|cost|list|expired/.test(
      q,
    );
  if (asksLiveData) return null;

  if (
    /^(fefo nima|fefo nima va qanday ishlaydi|fefo qanday ishlaydi|что такое fefo|что такое fefo и как это работает|what is fefo|what is fefo and how does it work)$/.test(
      q,
    )
  ) {
    if (lang === 'ru') {
      return 'FEFO (First Expired, First Out) — принцип отгрузки, при котором первой уходит годная партия с самым близким сроком годности. Просроченные партии система автоматически блокирует, чтобы снизить потери и ошибки.';
    }
    if (lang === 'en') {
      return 'FEFO (First Expired, First Out) ships the valid batch with the earliest expiry date first. Expired batches are blocked automatically to prevent errors and waste.';
    }
    return 'FEFO (First Expired, First Out) — muddati eng yaqin yaroqli partiyani birinchi bo‘lib chiqarish qoidasi. Muddati o‘tgan partiyalar avtomatik bloklanadi, bu xato va yo‘qotishlarni kamaytiradi.';
  }

  if (
    /^(dasturdan qanday foydalaniladi|dastur qanday ishlaydi|qanday foydalaniladi|как пользоваться программой|как работает программа|how do i use each section of the app|how do i use the app|how does this app work)$/.test(
      q,
    )
  ) {
    if (lang === 'ru') {
      return '- Карта склада (2D/3D): наблюдение за 4 роботами, конвейером и холодной камерой.\n- Сканер и Заказы: приёмка, отгрузка по FEFO и проверка DataMatrix.\n- Препараты, Поставщики, Аптеки: учёт, сроки и контакты.\n- Транспорт и Отчёты: маршруты OSRM, расход топлива и экономия.';
    }
    if (lang === 'en') {
      return '- Warehouse (2D/3D): watch 4 robots, conveyor, scanner, and cold room.\n- Scanner & Orders: inbound/outbound FEFO orders and DataMatrix checks.\n- Medicines, Suppliers, Pharmacies: inventory, expiry dates, and contacts.\n- Transport & Reports: OSRM routes, fuel costs, and comparisons.';
    }
    return '- Ombor xaritasi (2D/3D): 4 ta robot, konveyer va sovuq kamerani kuzatish.\n- Skaner va Buyurtmalar: kirim-chiqim (FEFO) va DataMatrix tekshiruvi.\n- Dorilar, Ta’minotchilar, Dorixonalar: qoldiq, muddat va kontaktlar.\n- Transport va Hisobot: OSRM marshrutlar, yoqilg‘i va xarajatlar.';
  }

  if (
    /^(sovuq zanjir nima|sovuq kamera nima|2 8 c nima|что такое холодная цепь|что такое холодная камера|what is cold chain|what is cold room)$/.test(
      q,
    )
  ) {
    if (lang === 'ru') {
      return 'Холодная цепь — хранение и доставка термочувствительных препаратов при температуре 2–8 °C. В программе такие товары помечены снежинкой, хранятся в камере S1–S4 и возятся рефрижераторами.';
    }
    if (lang === 'en') {
      return 'Cold chain keeps temperature-sensitive medicines at 2–8 °C during storage and delivery. In MedFlow, cold items sit in chamber S1–S4 and require refrigerated trucks.';
    }
    return 'Sovuq zanjir — haroratga sezgir dorilarni 2–8 °C sharoitda saqlash va yetkazib berish tizimi. Dasturda ular qor belgisi bilan ajratiladi, S1–S4 kamerasida saqlanadi va refrijeratorlarda tashiladi.';
  }

  if (
    /^(osrm nima|marshrut qanday tuziladi|marshrutlash nima|что такое osrm|как строятся маршруты|what is osrm|how are routes optimized)$/.test(
      q,
    )
  ) {
    if (lang === 'ru') {
      return 'Маршруты строятся по реальным дорогам Ташкента через OSRM и оптимизируются алгоритмом ближайшего соседа + 2-opt. Учитываются вместимость машин, вес/объём и потребность в холодильнике (2–8 °C).';
    }
    if (lang === 'en') {
      return 'Routes use real Tashkent roads via OSRM and are optimized with Nearest Neighbor + 2-opt. The planner respects truck weight/volume capacity and cold-chain (2–8 °C) needs.';
    }
    return 'Marshrutlar Toshkentning haqiqiy yo‘llari bo‘ylab OSRM orqali tuziladi va Nearest Neighbor + 2-opt bilan optimallashtiriladi. Bunda mashina sig‘imi va sovutkich (2–8 °C) talabi inobatga olinadi.';
  }

  if (
    /^(datamatrix nima|shtrix kod nima|что такое datamatrix|what is datamatrix)$/.test(
      q,
    )
  ) {
    if (lang === 'ru') {
      return 'DataMatrix — двумерный код на упаковке лекарства, содержащий код товара для быстрой проверки камерой или USB-сканером при приёмке и отгрузке.';
    }
    if (lang === 'en') {
      return 'DataMatrix is a 2D code on medicine boxes used for fast camera or USB scanner verification during inbound receiving and outbound picking.';
    }
    return 'DataMatrix — dori qutisidagi 2D kod bo‘lib, kirim va chiqim paytida kamera yoki USB skaner orqali tez va xatosiz tekshirish uchun ishlatiladi.';
  }

  return null;
}

/** Build a compact, question-relevant slice of live warehouse data */
function buildTargetedContext(
  question: string,
  props: Omit<AiAssistantDrawerProps, 't' | 'lang'>,
) {
  const {
    section,
    simTimeSec,
    warehouse,
    medicines,
    orders,
    pharmacies,
    suppliers,
    vehicles,
    trips,
    assumptions,
  } = props;

  const q = normalizeQuery(question);

  let expiredCount = 0;
  let nearExpiryCount = 0;
  let lowStockCount = 0;
  for (const m of medicines) {
    const st = getMedicineStatus(
      m,
      assumptions.nearExpiryDays,
      assumptions.lowStockThreshold,
    );
    if (st === 'expired') expiredCount++;
    else if (st === 'nearExpiry') nearExpiryCount++;
    else if (st === 'low') lowStockCount++;
  }

  const base: Record<string, unknown> = {
    today: SIM_TODAY_ISO,
    page: section,
    clock: formatSimClock(simTimeSec),
    warehouse: warehouse.name,
    alerts: {
      meds: medicines.length,
      expired: expiredCount,
      nearExpiry: nearExpiryCount,
      low: lowStockCount,
      nearDays: assumptions.nearExpiryDays,
    },
  };

  const wantsExpiryOrAlert =
    /muddat|otgan|o'tgan|yaqin|blok|kam|qoldiq|ogoh|просроч|истек|срок|малый|остат|expir|alert|low|fefo/.test(
      q,
    );
  const wantsMedicines =
    wantsExpiryOrAlert ||
    /dori|partiya|javon|sovuq|kamera|kapsula|tablet|ampula|sirop|quti|препарат|лекарств|парти|стеллаж|холод|medicine|drug|batch|shelf|stock|cold/.test(
      q,
    );
  const wantsTrips =
    /reys|marshrut|yoqilg|yo'l|masofa|km|xarajat|mashina|yuk|to'lish|tolish|рейс|маршрут|топлив|расход|расстоян|машин|транспорт|загруз|trip|route|fuel|cost|distance|truck|vehicle/.test(
      q,
    );
  const wantsOrders =
    /buyurtma|kirim|chiqim|robot|skaner|заказ|прием|приём|отгруз|робот|скан|order|inbound|outbound|robot|scan/.test(
      q,
    );
  const wantsSuppliers =
    /taminot|ta'minot|kompaniya|yetkazib beruvchi|поставщ|supplier|vendor/.test(q);
  const wantsPharmacies =
    /dorixona|manzil|tuman|аптек|район|адрес|pharmac|district/.test(q);

  // Also include directly named medicines/suppliers/pharmacies
  const matchedMeds = medicines.filter((m) => {
    const nm = m.name.toLowerCase();
    const firstWord = nm.split(/\s+/)[0];
    return q.includes(m.code.toLowerCase()) || (firstWord.length >= 4 && q.includes(firstWord));
  });

  if (wantsMedicines || matchedMeds.length > 0) {
    const pool =
      matchedMeds.length > 0
        ? matchedMeds
        : wantsExpiryOrAlert
          ? medicines.filter(
              (m) =>
                getMedicineStatus(
                  m,
                  assumptions.nearExpiryDays,
                  assumptions.lowStockThreshold,
                ) !== 'ok',
            )
          : medicines.slice(0, 12);

    base.medicines = pool.slice(0, 16).map((m) => ({
      code: m.code,
      name: m.name,
      batch: m.batch,
      qty: m.quantity,
      shelf: m.shelfId,
      temp: m.tempRange,
      exp: m.expiryDate,
      days: daysUntilExpiry(m.expiryDate),
      st: getMedicineStatus(m, assumptions.nearExpiryDays, assumptions.lowStockThreshold),
    }));
  }

  if (wantsTrips) {
    const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));
    const pharmacyMap = new Map(pharmacies.map((p) => [p.id, p]));
    const totalKm = Number(trips.reduce((s, tr) => s + tr.distanceKm, 0).toFixed(1));
    const totalCost = Math.round(trips.reduce((s, tr) => s + tr.fuelCostUzs, 0));
    base.transport = {
      vehicles: vehicles.length,
      totalKm,
      totalFuelUzs: totalCost,
      fuelPrices: {
        diesel: assumptions.dieselPriceUzs,
        petrol: assumptions.petrolPriceUzs,
        cng: assumptions.cngPriceUzs,
      },
      trips: trips.slice(0, 8).map((tr) => {
        const v = vehicleMap.get(tr.vehicleId);
        return {
          veh: v?.name ?? tr.vehicleId,
          plate: v?.plate ?? '',
          cold: Boolean(v?.refrigerated),
          stops: tr.pharmacyIds.map((id) => pharmacyMap.get(id)?.name ?? id),
          km: tr.distanceKm,
          min: tr.durationMin,
          fuel: tr.fuelUsed,
          costUzs: tr.fuelCostUzs,
          fillPct: tr.fillPercent,
          st: tr.status,
        };
      }),
    };
  }

  if (wantsOrders) {
    base.orders = {
      total: orders.length,
      queued: orders.filter((o) => o.status === 'queued').length,
      active: orders.filter((o) => o.status === 'inProgress' || o.status === 'scanning').length,
      done: orders.filter((o) => o.status === 'completed').length,
      blocked: orders.filter((o) => o.status === 'blocked').length,
      recent: orders.slice(0, 8).map((o) => ({
        code: o.code,
        type: o.type,
        med: o.medicineName,
        qty: o.quantity,
        shelf: o.targetShelfId,
        st: o.status,
      })),
    };
  }

  if (wantsSuppliers) {
    base.suppliers = suppliers.slice(0, 10).map((s) => ({
      name: s.companyName,
      contact: s.contactPerson,
      phone: s.phone,
      last: s.lastDeliveryDate,
      meds: s.medicinesSupplied.slice(0, 4),
    }));
  }

  if (wantsPharmacies) {
    base.pharmacies = pharmacies.slice(0, 12).map((p) => ({
      name: p.name,
      district: p.district,
      cold: p.requiresCold,
      kg: p.demandKg,
      hours: p.workingHours,
    }));
  }

  return base;
}

export function AiAssistantDrawer({
  t,
  lang,
  section,
  simTimeSec,
  warehouse,
  medicines,
  orders,
  pharmacies,
  suppliers,
  vehicles,
  trips,
  assumptions,
}: AiAssistantDrawerProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = setTimeout(() => inputRef.current?.focus(), 100);
      return () => clearTimeout(timer);
    }
  }, [open, messages.length, loading]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const mapErrorText = (code?: string) =>
    code === 'missing_key'
      ? t.assistant.errorMissingKey
      : code === 'rate_limit'
        ? t.assistant.errorRateLimit
        : code === 'api_key_error'
          ? t.assistant.errorApiKey
          : t.assistant.errorGeneric;

  const sendQuestion = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    const nowId = Date.now();
    const userMsg: ChatMessage = {
      id: `u-${nowId}`,
      role: 'user',
      text,
    };

    // Check instant local FAQ first (0ms latency, zero API tokens)
    const instantReply = getInstantFaqReply(text, lang);
    if (instantReply) {
      setMessages((prev) => [
        ...prev,
        userMsg,
        { id: `a-${nowId}`, role: 'assistant', text: instantReply },
      ]);
      setInput('');
      setLastFailedPrompt(null);
      return;
    }

    const nextHistory = [...messages.filter((m) => !m.error), userMsg];
    const assistantMsgId = `a-${nowId}`;

    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: assistantMsgId, role: 'assistant', text: '', streaming: true },
    ]);
    setInput('');
    setLastFailedPrompt(null);
    setLoading(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const targetedContext = buildTargetedContext(text, {
      section,
      simTimeSec,
      warehouse,
      medicines,
      orders,
      pharmacies,
      suppliers,
      vehicles,
      trips,
      assumptions,
    });

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        signal: controller.signal,
        body: JSON.stringify({
          lang,
          messages: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          context: targetedContext,
        }),
      });

      if (!response.ok || !response.body) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setLastFailedPrompt(text);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, text: mapErrorText(data.error), error: true, streaming: false }
              : m,
          ),
        );
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';
      let streamErrorCode: string | undefined;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const chunk of events) {
          const line = chunk.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          try {
            const payload = JSON.parse(jsonStr) as {
              delta?: string;
              done?: boolean;
              error?: string;
            };
            if (payload.error) {
              streamErrorCode = payload.error;
            } else if (payload.delta) {
              accumulated += payload.delta;
              const currentText = accumulated;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId ? { ...m, text: currentText } : m,
                ),
              );
              bottomRef.current?.scrollIntoView({ behavior: 'auto' });
            }
          } catch {
            // ignore malformed chunk
          }
        }
      }

      if (streamErrorCode && !accumulated) {
        setLastFailedPrompt(text);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, text: mapErrorText(streamErrorCode), error: true, streaming: false }
              : m,
          ),
        );
      } else if (!accumulated) {
        setLastFailedPrompt(text);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, text: t.assistant.errorGeneric, error: true, streaming: false }
              : m,
          ),
        );
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId ? { ...m, streaming: false } : m,
          ),
        );
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setLastFailedPrompt(text);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? { ...m, text: t.assistant.errorGeneric, error: true, streaming: false }
            : m,
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendQuestion(input);
    }
  };

  return (
    <>
      {/* Persistent floating trigger accessible from every page */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-[1100] h-12 px-4 rounded-full bg-[#0B3D2E] hover:bg-[#082F23] text-[#FAF6EB] border border-[#C6922B]/80 shadow-lg flex items-center gap-2 text-[13px] font-semibold cursor-pointer transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4BE67] no-print"
          aria-label={t.assistant.buttonLabel}
        >
          <Sparkles className="w-4 h-4 text-[#E4BE67]" />
          <span>{t.assistant.buttonLabel}</span>
        </button>
      )}

      {/* Slide-over chat panel */}
      {open && (
        <div
          className="fixed bottom-4 right-4 z-[1300] w-[calc(100vw-2rem)] sm:w-[410px] h-[min(620px,calc(100vh-5rem))] bg-white border border-[#C9D6CE] rounded-2xl shadow-2xl flex flex-col overflow-hidden no-print"
          role="dialog"
          aria-label={t.assistant.title}
        >
          {/* Header */}
          <div className="girih-header-bg px-4 py-3 text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#145440] border border-[#C6922B]/70 flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4 text-[#E4BE67]" />
              </div>
              <div className="min-w-0">
                <div className="text-[14.5px] font-bold text-[#FAF6EB] leading-tight truncate">
                  {t.assistant.title}
                </div>
                <div className="text-[11px] text-[#C7DDD4] truncate">
                  {t.assistant.subtitle}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    abortRef.current?.abort();
                    setLoading(false);
                    setMessages([]);
                    setLastFailedPrompt(null);
                  }}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#C7DDD4] hover:text-white hover:bg-[#145440] cursor-pointer"
                  aria-label={t.assistant.clear}
                  title={t.assistant.clear}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#C7DDD4] hover:text-white hover:bg-[#145440] cursor-pointer"
                aria-label={t.assistant.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="h-[2px] girih-band-strip shrink-0" aria-hidden="true" />

          {/* Safety reminder */}
          <div className="px-3.5 py-2 bg-[#FBF4E3] border-b border-[#E8CFA0] text-[11.5px] text-[#7A5207] flex items-start gap-2 shrink-0">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#A66A08]" />
            <span>{t.assistant.safetyNotice}</span>
          </div>

          {/* Messages area */}
          <div className="flex-1 overflow-y-auto custom-scroll p-3.5 space-y-3 bg-[#F6FAF7]">
            {/* Welcome card */}
            <div className="bg-white border border-[#D5E0D9] rounded-xl rounded-tl-sm px-3.5 py-2.5 text-[12.5px] text-[#10211B] leading-relaxed shadow-xs">
              {t.assistant.welcome}
            </div>

            {/* Quick prompts shown before first user message */}
            {messages.length === 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {t.assistant.quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendQuestion(prompt)}
                    disabled={loading}
                    className="text-left px-2.5 py-1.5 rounded-lg bg-white border border-[#C9D6CE] hover:border-[#0B3D2E] hover:bg-[#EAF2EE] text-[12px] text-[#0B3D2E] font-medium cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Chat messages */}
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-[12.5px] leading-relaxed whitespace-pre-wrap break-words ${
                    msg.role === 'user'
                      ? 'bg-[#0B3D2E] text-[#FAF6EB] rounded-tr-sm'
                      : msg.error
                        ? 'bg-[#FDF2F2] border border-[#E3B2B2] text-[#8F1D1D] rounded-tl-sm'
                        : 'bg-white border border-[#D5E0D9] text-[#10211B] rounded-tl-sm shadow-xs'
                  }`}
                >
                  {msg.error && (
                    <div className="flex items-center gap-1.5 font-semibold mb-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{msg.text}</span>
                    </div>
                  )}
                  {!msg.error && (
                    <>
                      {msg.text || (msg.streaming ? (
                        <span className="text-[#5E736A] italic">{t.assistant.thinking}</span>
                      ) : null)}
                      {msg.streaming && msg.text && (
                        <span className="ml-1.5 text-[11px] text-[#5E736A] italic">
                          {t.assistant.thinking}
                        </span>
                      )}
                    </>
                  )}
                  {msg.error && lastFailedPrompt && (
                    <button
                      type="button"
                      onClick={() => void sendQuestion(lastFailedPrompt)}
                      className="mt-1.5 inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#A62323] underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      {t.assistant.retry}
                    </button>
                  )}
                </div>
              </div>
            ))}

            <div ref={bottomRef} />
          </div>

          {/* Input composer */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-[#D5E0D9] flex items-end gap-2 shrink-0"
          >
            <textarea
              ref={inputRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t.assistant.placeholder}
              disabled={loading}
              className="flex-1 resize-none px-3 py-2 bg-[#F5F9F6] border border-[#C9D6CE] rounded-xl text-[13px] text-[#10211B] placeholder:text-[#6B8077] focus:outline-none focus:ring-2 focus:ring-[#C6922B]/60 focus:border-[#0B3D2E] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="h-10 w-10 rounded-xl bg-[#0B3D2E] hover:bg-[#082F23] text-[#FAF6EB] flex items-center justify-center shrink-0 disabled:opacity-45 cursor-pointer transition-colors"
              aria-label={t.assistant.send}
            >
              <Send className="w-4 h-4 text-[#E4BE67]" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}

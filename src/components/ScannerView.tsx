import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Ban,
  Camera,
  CameraOff,
  CheckCircle2,
  Download,
  Keyboard,
  Plus,
  Printer,
  QrCode,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  Warehouse,
  X,
} from 'lucide-react';
import { SHELVES, SIM_TODAY_ISO } from '../data/initialData';
import type { TranslationDict } from '../i18n/translations';
import type {
  Assumptions,
  Medicine,
  MedicineForm,
  Pharmacy,
  StorageTemp,
  WarehouseOrder,
} from '../types/pharma';
import {
  daysUntilExpiry,
  getMedicineStatus,
  pickOptimalShelf,
} from '../utils/pharmaLogic';
import { DataMatrixCode, downloadDataMatrixPng } from './DataMatrixCode';
import { MedicineFormEmblem } from './PharmaVisuals';

interface ScannerViewProps {
  t: TranslationDict;
  medicines: Medicine[];
  pharmacies: Pharmacy[];
  assumptions: Assumptions;
  onCreateInbound: (medCode: string, qty: number) => WarehouseOrder | null;
  onCreateOutbound: (medCode: string, qty: number, pharmacyId?: string) => WarehouseOrder | null;
  onVerifyOrder: (orderId: string, matched: boolean, scannedCode: string) => void;
  onRegisterMedicine: (data: Omit<Medicine, 'id' | 'tempRange'>) => Medicine;
  onOpenWarehouse: () => void;
}

function findMedicineByScannedCode(
  medicines: Medicine[],
  rawInput: string,
): Medicine | undefined {
  const cleaned = rawInput.trim();
  if (!cleaned) return undefined;
  const upper = cleaned.toUpperCase();
  // 1. Exact code or batch match
  const exact = medicines.find(
    (m) => m.code.toUpperCase() === upper || m.batch.toUpperCase() === upper,
  );
  if (exact) return exact;
  // 2. GS1 / delimited DataMatrix payload containing code
  return medicines.find((m) => upper.includes(m.code.toUpperCase()));
}

export function ScannerView({
  t,
  medicines,
  pharmacies,
  assumptions,
  onCreateInbound,
  onCreateOutbound,
  onVerifyOrder,
  onRegisterMedicine,
  onOpenWarehouse,
}: ScannerViewProps) {
  const [subTab, setSubTab] = useState<'scan' | 'labels'>('scan');
  const [mode, setMode] = useState<'inbound' | 'outbound'>('inbound');
  const [manualCode, setManualCode] = useState('');
  const [scanAnim, setScanAnim] = useState(false);
  const [lastScannedCode, setLastScannedCode] = useState<string>('');
  const [matchedMedId, setMatchedMedId] = useState<string | null>(null);
  const [unknownCode, setUnknownCode] = useState<string | null>(null);
  const [qty, setQty] = useState<number>(10);
  const [pharmacyId, setPharmacyId] = useState<string>(pharmacies[0]?.id ?? '');
  const [actionBanner, setActionBanner] = useState<{
    kind: 'success' | 'error';
    text: string;
    order?: WarehouseOrder;
  } | null>(null);

  // Outbound verification scanner state
  const [verifyTarget, setVerifyTarget] = useState<WarehouseOrder | null>(null);
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyResult, setVerifyResult] = useState<{
    matched: boolean;
    scanned: string;
  } | null>(null);

  // Registration modal state for unknown scanned code
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [regCode, setRegCode] = useState('');
  const [regName, setRegName] = useState('');
  const [regForm, setRegForm] = useState<MedicineForm>('tablet');
  const [regBatch, setRegBatch] = useState('');
  const [regExpiry, setRegExpiry] = useState('2028-06-30');
  const [regTemp, setRegTemp] = useState<StorageTemp>('ambient');
  const [regQty, setRegQty] = useState(20);
  const [regMinStock, setRegMinStock] = useState(15);
  const [regWeight, setRegWeight] = useState(1.2);
  const [regVolume, setRegVolume] = useState(2.0);
  const [regShelf, setRegShelf] = useState('A1');
  const [regAge, setRegAge] = useState('12+ yosh');
  const [regPreg, setRegPreg] = useState('Shifokor maslahati bilan');

  // Single-label print filter
  const [printOnlyMedId, setPrintOnlyMedId] = useState<string | null>(null);

  // Camera reader state
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const sampleIdxRef = useRef<number>(0);

  const matchedMed = matchedMedId
    ? medicines.find((m) => m.id === matchedMedId) ?? null
    : null;

  useEffect(() => {
    if (!pharmacyId && pharmacies[0]) {
      setPharmacyId(pharmacies[0].id);
    }
  }, [pharmacies, pharmacyId]);

  const stopCamera = useCallback(() => {
    if (controlsRef.current) {
      try {
        controlsRef.current.stop();
      } catch {
        // ignore stop errors
      }
      controlsRef.current = null;
    }
    setCameraOn(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      if (scanTimerRef.current) {
        window.clearTimeout(scanTimerRef.current);
      }
    };
  }, [stopCamera]);

  const runLaserScan = useCallback(
    (rawCode: string) => {
      const code = rawCode.trim();
      if (!code) return;
      setActionBanner(null);
      setUnknownCode(null);
      setLastScannedCode(code);
      setScanAnim(true);

      if (scanTimerRef.current) {
        window.clearTimeout(scanTimerRef.current);
      }
      scanTimerRef.current = window.setTimeout(() => {
        setScanAnim(false);
        const found = findMedicineByScannedCode(medicines, code);
        if (found) {
          setMatchedMedId(found.id);
          setUnknownCode(null);
        } else {
          setMatchedMedId(null);
          setUnknownCode(code);
          // Pre-fill new medicine registration fields
          setRegCode(code.toUpperCase());
          setRegBatch(`SR-${code.slice(-4).toUpperCase() || '2501'}`);
          setRegName('');
          setRegExpiry('2028-06-30');
          setRegTemp('ambient');
          setRegShelf('A1');
        }
      }, 950);
    },
    [medicines],
  );

  const startCamera = useCallback(async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(t.scanner.cameraUnsupported);
      return;
    }
    try {
      setCameraOn(true);
      // Small tick so <video> mounts before zxing attaches
      await new Promise((r) => setTimeout(r, 80));
      const videoEl = videoRef.current;
      if (!videoEl) {
        setCameraOn(false);
        return;
      }
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.DATA_MATRIX,
        BarcodeFormat.QR_CODE,
        BarcodeFormat.CODE_128,
        BarcodeFormat.EAN_13,
        BarcodeFormat.EAN_8,
        BarcodeFormat.CODE_39,
      ]);
      const reader = new BrowserMultiFormatReader(hints);
      const controls = await reader.decodeFromConstraints(
        { video: { facingMode: 'environment' } },
        videoEl,
        (result) => {
          if (result) {
            const text = result.getText();
            if (text) {
              stopCamera();
              runLaserScan(text);
            }
          }
        },
      );
      controlsRef.current = controls;
    } catch {
      stopCamera();
      setCameraError(t.scanner.cameraError);
    }
  }, [runLaserScan, stopCamera, t.scanner.cameraError, t.scanner.cameraUnsupported]);

  const handleSampleScan = () => {
    if (medicines.length === 0) return;
    const med = medicines[sampleIdxRef.current % medicines.length];
    sampleIdxRef.current += 1;
    setManualCode(med.code);
    runLaserScan(med.code);
  };

  const handleConfirmAction = () => {
    if (!matchedMed) return;
    const safeQty = Math.max(1, Number(qty) || 1);
    if (mode === 'inbound') {
      const ord = onCreateInbound(matchedMed.code, safeQty);
      if (ord) {
        setActionBanner({
          kind: 'success',
          text: `${t.scanner.inboundDispatched}: ${ord.code} → ${ord.targetShelfId ?? matchedMed.shelfId}`,
          order: ord,
        });
      }
    } else {
      const ord = onCreateOutbound(matchedMed.code, safeQty, pharmacyId || undefined);
      if (ord) {
        if (ord.status === 'blocked') {
          setActionBanner({
            kind: 'error',
            text: `${ord.code}: ${t.scanner.outboundBlocked}`,
            order: ord,
          });
        } else {
          setActionBanner({
            kind: 'success',
            text: `${t.scanner.outboundDispatched} (${ord.code})`,
            order: ord,
          });
          setVerifyTarget(ord);
          setVerifyResult(null);
          setVerifyInput('');
        }
      }
    }
  };

  const handleVerifyCheck = (codeToCheck: string) => {
    if (!verifyTarget) return;
    const trimmed = codeToCheck.trim();
    if (!trimmed) return;
    const upper = trimmed.toUpperCase();
    const expected = verifyTarget.medicineCode.toUpperCase();
    const matched = upper === expected || upper.includes(expected);
    setVerifyResult({ matched, scanned: trimmed });
    onVerifyOrder(verifyTarget.id, matched, trimmed);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regCode.trim() || !regName.trim()) return;
    const chosenShelf =
      SHELVES.find((s) => s.id === regShelf && s.zone === regTemp)?.id ??
      SHELVES.find((s) => s.zone === regTemp)?.id ??
      'A1';
    const created = onRegisterMedicine({
      code: regCode.trim().toUpperCase(),
      name: regName.trim(),
      form: regForm,
      batch: regBatch.trim() || `SR-${Date.now().toString().slice(-4)}`,
      expiryDate: regExpiry || SIM_TODAY_ISO,
      storageTemp: regTemp,
      quantity: Math.max(0, Number(regQty) || 0),
      minStock: Math.max(1, Number(regMinStock) || 10),
      boxWeightKg: Math.max(0.1, Number(regWeight) || 1),
      boxVolumeL: Math.max(0.1, Number(regVolume) || 1),
      shelfId: chosenShelf,
      ageRestriction: regAge.trim() || '—',
      pregnancyWarning: regPreg.trim() || '—',
    });
    setShowRegisterModal(false);
    setUnknownCode(null);
    setMatchedMedId(created.id);
    setLastScannedCode(created.code);
    setActionBanner({
      kind: 'success',
      text: `${t.crud.savedOk}: ${created.code} — ${created.name}`,
    });
  };

  const handlePrintAll = () => {
    setPrintOnlyMedId(null);
    window.setTimeout(() => window.print(), 100);
  };

  const handlePrintOne = (medId: string) => {
    setPrintOnlyMedId(medId);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(() => setPrintOnlyMedId(null), 500);
    }, 100);
  };

  const printableMedicines = printOnlyMedId
    ? medicines.filter((m) => m.id === printOnlyMedId)
    : medicines;

  return (
    <div className="space-y-4">
      {/* Header & Sub-tab Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#10211B]">
            {t.scanner.title}
          </h1>
          <p className="text-[13.5px] text-[#435A51]">{t.scanner.subtitle}</p>
        </div>

        <div className="flex items-center gap-0.5 p-1 bg-[#E6EFE9] border border-[#D5E0D9] rounded-lg self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('scan')}
            className={`h-8 px-3.5 rounded-md text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'scan'
                ? 'bg-[#0B3D2E] text-[#FAF6EB] shadow-xs'
                : 'text-[#435A51] hover:text-[#10211B]'
            }`}
          >
            <ScanLine className="w-3.5 h-3.5" />
            {t.scanner.scanTab}
          </button>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setSubTab('labels');
            }}
            className={`h-8 px-3.5 rounded-md text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'labels'
                ? 'bg-[#0B3D2E] text-[#FAF6EB] shadow-xs'
                : 'text-[#435A51] hover:text-[#10211B]'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            {t.scanner.labelsTab}
          </button>
        </div>
      </div>

      {/* SCANNER WORKSPACE */}
      {subTab === 'scan' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-4 items-start no-print">
          {/* Left Panel: Mode Switcher + 3 Scan Input Methods */}
          <div className="space-y-4">
            {/* Kirim / Chiqim Mode Toggle */}
            <div className="girih-light-bg border border-[#D5E0D9] rounded-xl p-4 space-y-3">
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#E6EFE9] border border-[#D5E0D9] rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setMode('inbound');
                    setActionBanner(null);
                  }}
                  className={`h-9 rounded-md text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    mode === 'inbound'
                      ? 'bg-[#0B3D2E] text-[#FAF6EB] shadow-xs'
                      : 'text-[#435A51] hover:text-[#10211B]'
                  }`}
                >
                  <ArrowDownToLine className="w-4 h-4" />
                  {t.scanner.modeInbound}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('outbound');
                    setActionBanner(null);
                  }}
                  className={`h-9 rounded-md text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    mode === 'outbound'
                      ? 'bg-[#1B5E7A] text-white shadow-xs'
                      : 'text-[#435A51] hover:text-[#10211B]'
                  }`}
                >
                  <ArrowUpFromLine className="w-4 h-4" />
                  {t.scanner.modeOutbound}
                </button>
              </div>
              <p className="text-[12.5px] text-[#435A51]">
                {mode === 'inbound' ? t.scanner.inboundHint : t.scanner.outboundHint}
              </p>
            </div>

            {/* Method 1: Camera Reader */}
            <div className="bg-white border border-[#D5E0D9] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[13.5px] font-bold text-[#10211B] inline-flex items-center gap-2">
                  <Camera className="w-4 h-4 text-[#0B3D2E]" />
                  {t.scanner.methodCamera}
                </h2>
                {cameraOn ? (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="h-8 px-3 rounded-lg bg-[#FCECEC] border border-[#E3B2B2] text-[#A62323] text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#F9DADA] cursor-pointer"
                  >
                    <CameraOff className="w-3.5 h-3.5" />
                    {t.scanner.cameraStop}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="h-8 px-3 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#082F23] cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#E4BE67]" />
                    {t.scanner.cameraStart}
                  </button>
                )}
              </div>

              {cameraOn ? (
                <div className="relative rounded-xl overflow-hidden bg-[#082F23] border-2 border-[#C6922B] aspect-video">
                  <video
                    ref={videoRef}
                    className="w-full h-full object-cover"
                    muted
                    playsInline
                  />
                  {/* Aiming reticle & laser line */}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="relative w-44 h-44 border-2 border-[#E4BE67]/90 rounded-xl overflow-hidden">
                      <div className="scanner-laser-anim absolute inset-x-0 top-1/2 h-[2.5px] bg-[#FF4D4F] shadow-[0_0_10px_#FF4D4F]" />
                    </div>
                  </div>
                  <div className="pointer-events-none absolute bottom-2 inset-x-0 text-center">
                    <span className="text-[11.5px] font-semibold text-[#FAF6EB] bg-[#082F23]/80 px-2.5 py-1 rounded-md">
                      {t.scanner.cameraActive}
                    </span>
                  </div>
                </div>
              ) : (
                cameraError && (
                  <p className="text-[12.5px] text-[#A62323] bg-[#FCECEC] border border-[#E5B8B8] rounded-lg px-3 py-2">
                    {cameraError}
                  </p>
                )
              )}
            </div>

            {/* Method 2: Manual / USB HID Scanner Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runLaserScan(manualCode);
              }}
              className="bg-white border border-[#D5E0D9] rounded-xl p-4 space-y-3"
            >
              <h2 className="text-[13.5px] font-bold text-[#10211B] inline-flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-[#0B3D2E]" />
                {t.scanner.methodManual}
              </h2>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder={t.scanner.manualPlaceholder}
                  className="flex-1 h-10 px-3 text-[13px] font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg text-[#10211B] placeholder:text-[#6B8077] focus-visible:outline-none focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#C6922B]"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[13px] font-semibold hover:bg-[#082F23] cursor-pointer whitespace-nowrap"
                >
                  {t.scanner.manualSubmit}
                </button>
              </div>

              {/* Method 3: Quick scan button */}
              <div className="pt-2 border-t border-[#E6EEE8] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleSampleScan}
                  className="h-9 px-3.5 rounded-lg bg-[#FBF4E3] border border-[#E6CFA0] text-[#7D560D] text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#F5E7C4] cursor-pointer transition-colors"
                >
                  <ScanLine className="w-4 h-4 text-[#C6922B]" />
                  {t.scanner.sampleScanBtn}
                </button>
                <span className="text-[11.5px] text-[#5E736A] font-mono">
                  {medicines[0]?.code ?? 'UZ-1001'} · {medicines[3]?.code ?? 'UZ-1004'}
                </span>
              </div>
            </form>
          </div>

          {/* Right Panel: Laser Animation + Medicine Card + Inbound/Outbound Actions + Verification */}
          <div className="space-y-4">
            {/* Active laser scanning visual frame */}
            {scanAnim && (
              <div className="girih-header-bg border-2 border-[#C6922B] rounded-xl p-8 flex flex-col items-center justify-center gap-4 text-center shadow-md">
                <div className="relative w-40 h-40 rounded-xl bg-[#082F23] border border-[#C6922B]/80 flex items-center justify-center overflow-hidden">
                  <QrCode className="w-24 h-24 text-[#E4BE67]/30" />
                  <div className="scanner-laser-anim absolute inset-x-0 top-1/2 h-[3px] bg-[#FF4D4F] shadow-[0_0_16px_#FF4D4F]" />
                </div>
                <div className="text-[#FAF6EB]">
                  <p className="font-semibold text-[15px]">{t.scanner.scanningNow}</p>
                  <p className="font-mono text-[12.5px] text-[#E4BE67] mt-0.5">
                    {lastScannedCode}
                  </p>
                </div>
              </div>
            )}

            {/* Idle prompt when nothing scanned yet */}
            {!scanAnim && !matchedMed && !unknownCode && (
              <div className="bg-white border border-dashed border-[#B7C9BE] rounded-xl p-10 text-center space-y-2.5">
                <div className="w-14 h-14 mx-auto rounded-xl bg-[#EAF2EE] flex items-center justify-center">
                  <ScanLine className="w-7 h-7 text-[#0B3D2E]" />
                </div>
                <p className="text-[14px] font-semibold text-[#10211B]">
                  {t.scanner.readyPrompt}
                </p>
                <p className="text-[12.5px] text-[#5E736A]">
                  {t.scanner.manualPlaceholder}
                </p>
              </div>
            )}

            {/* Unknown code -> Offer instant registration */}
            {!scanAnim && unknownCode && (
              <div className="bg-white border border-[#E6CFA0] rounded-xl p-5 space-y-3 shadow-xs">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#FBF4E3] flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5 text-[#A66A08]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[16px] font-bold text-[#10211B]">
                      {t.scanner.notFoundTitle}
                    </h2>
                    <p className="font-mono text-[13px] font-semibold text-[#9A6D14] mt-0.5">
                      {unknownCode}
                    </p>
                    <p className="text-[13px] text-[#435A51] mt-1">
                      {t.scanner.notFoundDesc}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(true)}
                  className="h-9 px-4 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#082F23] cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#E4BE67]" />
                  {t.scanner.registerTitle}
                </button>
              </div>
            )}

            {/* Scanned Medicine Card */}
            {!scanAnim && matchedMed && (() => {
              const status = getMedicineStatus(
                matchedMed,
                assumptions.nearExpiryDays,
                assumptions.lowStockThreshold,
              );
              const daysLeft = daysUntilExpiry(matchedMed.expiryDate);
              const isCold = matchedMed.storageTemp === 'cold';
              const autoShelf = pickOptimalShelf(matchedMed);

              return (
                <div className="bg-white border border-[#D5E0D9] rounded-xl overflow-hidden shadow-xs scan-card-enter">
                  <div className="girih-header-bg px-5 py-4 text-white flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <MedicineFormEmblem
                        form={matchedMed.form}
                        cold={isCold}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <div className="text-[11.5px] font-mono text-[#E4BE67]">
                          {matchedMed.code} · {matchedMed.batch}
                        </div>
                        <h2 className="text-[19px] font-bold text-[#FAF6EB] leading-snug">
                          {matchedMed.name}
                        </h2>
                        <div className="text-[12px] text-[#C7DDD4] mt-0.5 flex flex-wrap items-center gap-2">
                          <span>{t.medicines.forms[matchedMed.form]}</span>
                          <span>·</span>
                          <span className={isCold ? 'text-[#9CD3F0] font-semibold inline-flex items-center gap-1' : ''}>
                            {isCold && <Snowflake className="w-3.5 h-3.5" />}
                            {matchedMed.tempRange}
                          </span>
                        </div>
                      </div>
                    </div>
                    <DataMatrixCode
                      value={matchedMed.code}
                      size={74}
                      scale={3}
                      className="shrink-0"
                    />
                  </div>
                  <div className="h-[2px] girih-band-strip" aria-hidden="true" />

                  <div className="p-5 space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12.5px] pb-4 border-b border-[#E6EEE8]">
                      <div>
                        <span className="text-[#5E736A] block text-[11px]">{t.medicines.cols.expiry}</span>
                        <span className={`font-mono font-bold tabular-nums ${daysLeft < 0 ? 'text-[#A62323]' : daysLeft <= assumptions.nearExpiryDays ? 'text-[#A66A08]' : 'text-[#10211B]'}`}>
                          {matchedMed.expiryDate}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#5E736A] block text-[11px]">{t.medicines.cols.qty}</span>
                        <span className="font-mono font-bold text-[16px] text-[#0B3D2E] tabular-nums">
                          {matchedMed.quantity}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#5E736A] block text-[11px]">{t.medicines.cols.shelf}</span>
                        <span className="font-mono font-bold text-[16px] text-[#0B3D2E]">
                          {mode === 'inbound' ? autoShelf.id : matchedMed.shelfId}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#5E736A] block text-[11px]">{t.medicines.cols.status}</span>
                        <span
                          className={`font-semibold ${
                            status === 'expired'
                              ? 'text-[#A62323]'
                              : status === 'ok'
                                ? 'text-[#0B3D2E]'
                                : 'text-[#A66A08]'
                          }`}
                        >
                          {t.medicines.statuses[status]}
                        </span>
                      </div>
                    </div>

                    {/* Warnings */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12.5px]">
                      <div className="p-2.5 rounded-lg bg-[#FBF4E3] border border-[#E6CFA0] flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-[#A66A08] shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold text-[#7D560D] block text-[11px]">
                            {t.medicines.card.ageRestriction}
                          </span>
                          <span className="text-[#5C3F09]">{matchedMed.ageRestriction}</span>
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#FCECEC] border border-[#E5B8B8] flex items-start gap-2">
                        <ShieldAlert className="w-4 h-4 text-[#A62323] shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold text-[#8E1C1C] block text-[11px]">
                            {t.medicines.card.pregnancyWarning}
                          </span>
                          <span className="text-[#6B1D1D]">{matchedMed.pregnancyWarning}</span>
                        </div>
                      </div>
                    </div>

                    {/* Kirim / Chiqim Action Controls */}
                    <div className="pt-3 border-t border-[#E6EEE8] flex flex-col sm:flex-row sm:items-end gap-2.5">
                      <label className="w-full sm:w-24">
                        <span className="text-[11.5px] font-medium text-[#435A51] block mb-1">
                          {t.scanner.qtyLabel}
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={200}
                          value={qty}
                          onChange={(e) => setQty(Number(e.target.value))}
                          className="w-full h-9 px-2.5 font-mono text-[13px] tabular-nums bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
                        />
                      </label>

                      {mode === 'outbound' && (
                        <label className="flex-1">
                          <span className="text-[11.5px] font-medium text-[#435A51] block mb-1">
                            {t.scanner.pharmacyLabel}
                          </span>
                          <select
                            value={pharmacyId}
                            onChange={(e) => setPharmacyId(e.target.value)}
                            className="w-full h-9 px-2.5 text-[13px] bg-white border border-[#C9D6CE] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
                          >
                            {pharmacies.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                      <button
                        type="button"
                        onClick={handleConfirmAction}
                        className={`h-9 px-4 rounded-lg text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                          mode === 'inbound'
                            ? 'bg-[#0B3D2E] text-[#FAF6EB] hover:bg-[#082F23]'
                            : 'bg-[#1B5E7A] text-white hover:bg-[#144960]'
                        }`}
                      >
                        {mode === 'inbound' ? (
                          <>
                            <ArrowDownToLine className="w-4 h-4 text-[#E4BE67]" />
                            {t.scanner.confirmInbound}
                          </>
                        ) : (
                          <>
                            <ArrowUpFromLine className="w-4 h-4" />
                            {t.scanner.confirmOutbound}
                          </>
                        )}
                      </button>
                    </div>

                    {/* Action feedback banner */}
                    {actionBanner && (
                      <div
                        className={`rounded-lg px-3.5 py-2.5 text-[12.5px] flex flex-wrap items-center justify-between gap-2 border ${
                          actionBanner.kind === 'success'
                            ? 'bg-[#EAF2EE] border-[#BBD3C4] text-[#0B3D2E]'
                            : 'bg-[#FCECEC] border-[#E5B8B8] text-[#A62323]'
                        }`}
                      >
                        <span className="font-semibold inline-flex items-center gap-1.5">
                          {actionBanner.kind === 'success' ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                          ) : (
                            <Ban className="w-4 h-4 shrink-0" />
                          )}
                          {actionBanner.text}
                        </span>
                        {actionBanner.kind === 'success' && (
                          <button
                            type="button"
                            onClick={onOpenWarehouse}
                            className="inline-flex items-center gap-1 font-bold underline cursor-pointer whitespace-nowrap"
                          >
                            <Warehouse className="w-3.5 h-3.5" />
                            {t.scanner.openWarehouse}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Outbound Verification Scanner Panel */}
            {verifyTarget && (
              <div className="bg-white border-2 border-[#1B5E7A] rounded-xl p-4 space-y-3 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-[14px] font-bold text-[#10211B] inline-flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#1B5E7A]" />
                      {t.scanner.verifyTitle}
                    </h3>
                    <p className="text-[12px] text-[#435A51] mt-0.5">
                      {t.scanner.verifyHint}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setVerifyTarget(null);
                      setVerifyResult(null);
                    }}
                    className="p-1 rounded text-[#5E736A] hover:text-[#10211B] cursor-pointer"
                    aria-label={t.scanner.verifyClear}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-[12.5px] bg-[#EEF5F8] rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#10211B]">
                    {verifyTarget.code} — {verifyTarget.medicineName}
                  </span>
                  <span className="font-mono text-[12px] text-[#1B5E7A] font-bold">
                    {t.scanner.expectedCode}: {verifyTarget.medicineCode}
                  </span>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleVerifyCheck(verifyInput);
                  }}
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <input
                    type="text"
                    value={verifyInput}
                    onChange={(e) => setVerifyInput(e.target.value)}
                    placeholder={t.scanner.verifyPlaceholder}
                    className="flex-1 h-9 px-3 font-mono text-[12.5px] bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
                  />
                  <button
                    type="submit"
                    className="h-9 px-4 rounded-lg bg-[#1B5E7A] text-white text-[12.5px] font-semibold hover:bg-[#144960] cursor-pointer whitespace-nowrap"
                  >
                    {t.scanner.verifyBtn}
                  </button>
                </form>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setVerifyInput(verifyTarget.medicineCode);
                      handleVerifyCheck(verifyTarget.medicineCode);
                    }}
                    className="h-8 px-3 rounded-md bg-[#EAF2EE] border border-[#BBD3C4] text-[#0B3D2E] text-[12px] font-semibold cursor-pointer hover:bg-[#DCEAE2]"
                  >
                    {t.scanner.verifyQuickMatch}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const other =
                        medicines.find((m) => m.code !== verifyTarget.medicineCode)?.code ??
                        'UZ-9999';
                      setVerifyInput(other);
                      handleVerifyCheck(other);
                    }}
                    className="h-8 px-3 rounded-md bg-[#FCECEC] border border-[#E5B8B8] text-[#A62323] text-[12px] font-semibold cursor-pointer hover:bg-[#F9DADA]"
                  >
                    {t.scanner.verifyQuickMismatch}
                  </button>
                </div>

                {verifyResult && (
                  <div
                    className={`rounded-lg px-3.5 py-2.5 text-[12.5px] font-semibold flex items-center gap-2 border ${
                      verifyResult.matched
                        ? 'bg-[#EAF2EE] border-[#0B3D2E] text-[#0B3D2E]'
                        : 'bg-[#FCECEC] border-[#A62323] text-[#A62323]'
                    }`}
                  >
                    {verifyResult.matched ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <Ban className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {verifyResult.matched
                        ? `${t.scanner.verifyMatch} (${verifyResult.scanned})`
                        : `${t.scanner.verifyMismatch} (${t.scanner.scannedCode}: ${verifyResult.scanned})`}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PRINTABLE DATAMATRIX LABELS TAB */}
      {subTab === 'labels' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#D5E0D9] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
            <div>
              <h2 className="text-[15px] font-bold text-[#10211B]">
                {t.scanner.labelsTitle} ({medicines.length})
              </h2>
              <p className="text-[12.5px] text-[#435A51]">
                {t.scanner.labelsSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={handlePrintAll}
              className="h-9 px-4 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#082F23] cursor-pointer whitespace-nowrap self-start sm:self-auto"
            >
              <Printer className="w-4 h-4 text-[#E4BE67]" />
              {t.scanner.printAll}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 print:grid-cols-3 print:gap-2">
            {printableMedicines.map((med) => (
              <div
                key={med.id}
                className="print-label-card bg-white border border-[#D5E0D9] rounded-xl p-3.5 flex flex-col gap-2.5"
              >
                <div className="flex items-start gap-3">
                  <DataMatrixCode
                    value={med.code}
                    size={84}
                    scale={4}
                    alt={`${med.code} DataMatrix`}
                    className="shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="font-mono text-[12px] font-bold text-[#0B3D2E]">
                      {med.code}
                    </div>
                    <p className="text-[13.5px] font-bold text-[#10211B] leading-snug line-clamp-2">
                      {med.name}
                    </p>
                    <p className="text-[11px] font-mono text-[#5E736A]">
                      {med.batch} · {med.shelfId}
                    </p>
                    <p className="text-[11px] font-mono text-[#435A51]">
                      {med.expiryDate}
                    </p>
                    <p className={`text-[11px] font-semibold ${med.storageTemp === 'cold' ? 'text-[#1E6F9F]' : 'text-[#435A51]'}`}>
                      {med.tempRange}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E6EEE8] flex items-center justify-end gap-2 no-print">
                  <button
                    type="button"
                    onClick={() => downloadDataMatrixPng(med.code, `datamatrix-${med.code}.png`)}
                    className="h-7 px-2.5 rounded-md border border-[#C9D6CE] text-[11.5px] font-medium text-[#10211B] hover:bg-[#EAF2EE] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    {t.scanner.downloadPng}
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintOne(med.id)}
                    className="h-7 px-2.5 rounded-md bg-[#0B3D2E] text-[#FAF6EB] text-[11.5px] font-semibold hover:bg-[#082F23] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3 h-3 text-[#E4BE67]" />
                    {t.scanner.printOne}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Unknown Code -> Register New Medicine Modal */}
      {showRegisterModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#082F23]/55 backdrop-blur-[2px] p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowRegisterModal(false)}
        >
          <form
            onSubmit={handleRegisterSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-white rounded-xl border border-[#C9D6CE] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
          >
            <div className="girih-header-bg px-5 py-3.5 text-white flex items-center justify-between gap-3">
              <h2 className="text-[16px] font-bold text-[#FAF6EB]">
                {t.scanner.registerTitle}
              </h2>
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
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
                  value={regCode}
                  onChange={(e) => setRegCode(e.target.value)}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.name} *</span>
                <input
                  required
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.form}</span>
                <select
                  value={regForm}
                  onChange={(e) => setRegForm(e.target.value as MedicineForm)}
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
                  value={regTemp}
                  onChange={(e) => {
                    const next = e.target.value as StorageTemp;
                    setRegTemp(next);
                    const s = SHELVES.find((sh) => sh.zone === next);
                    if (s) setRegShelf(s.id);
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
                  value={regBatch}
                  onChange={(e) => setRegBatch(e.target.value)}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.expiryDate}</span>
                <input
                  type="date"
                  value={regExpiry}
                  onChange={(e) => setRegExpiry(e.target.value)}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.quantity}</span>
                <input
                  type="number"
                  min={0}
                  value={regQty}
                  onChange={(e) => setRegQty(Number(e.target.value))}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.minStock}</span>
                <input
                  type="number"
                  min={1}
                  value={regMinStock}
                  onChange={(e) => setRegMinStock(Number(e.target.value))}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.boxWeightKg}</span>
                <input
                  type="number"
                  step="0.1"
                  min={0.1}
                  value={regWeight}
                  onChange={(e) => setRegWeight(Number(e.target.value))}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.boxVolumeL}</span>
                <input
                  type="number"
                  step="0.1"
                  min={0.1}
                  value={regVolume}
                  onChange={(e) => setRegVolume(Number(e.target.value))}
                  className="w-full h-9 px-3 font-mono bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.shelfId}</span>
                <select
                  value={regShelf}
                  onChange={(e) => setRegShelf(e.target.value)}
                  className="w-full h-9 px-2.5 font-mono bg-white border border-[#C9D6CE] rounded-lg"
                >
                  {SHELVES.filter((s) => s.zone === regTemp).map((s) => (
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
                  value={regAge}
                  onChange={(e) => setRegAge(e.target.value)}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#2F473E]">{t.crud.fields.pregnancyWarning}</span>
                <input
                  type="text"
                  value={regPreg}
                  onChange={(e) => setRegPreg(e.target.value)}
                  className="w-full h-9 px-3 bg-[#F5F9F6] border border-[#C9D6CE] rounded-lg"
                />
              </label>
            </div>

            <div className="px-5 py-3.5 border-t border-[#E5ECE7] bg-[#F8FBF9] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                className="h-9 px-4 rounded-lg border border-[#C9D6CE] bg-white text-[12.5px] font-medium text-[#10211B] hover:bg-[#EAF2EE] cursor-pointer"
              >
                {t.crud.cancel}
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12.5px] font-semibold hover:bg-[#082F23] cursor-pointer"
              >
                {t.scanner.registerBtn}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

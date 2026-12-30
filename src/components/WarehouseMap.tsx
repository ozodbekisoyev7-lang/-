import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Box,
  Play,
  ScanLine,
  Snowflake,
  Truck,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  CHARGING_DOCKS,
  CONVEYOR_END,
  CONVEYOR_START,
  LOADING_BAY_POINT,
  RECEIVING_POINT,
  SHELVES,
  WAREHOUSE_H,
  WAREHOUSE_W,
} from '../data/initialData';
import type { TranslationDict } from '../i18n/translations';
import type {
  Assumptions,
  Medicine,
  Robot,
  Vehicle,
  WarehouseOrder,
} from '../types/pharma';
import { MedicineFormEmblem } from './PharmaVisuals';
import { Warehouse3DView } from './Warehouse3DView';

interface WarehouseMapProps {
  t: TranslationDict;
  robots: Robot[];
  medicines: Medicine[];
  orders: WarehouseOrder[];
  activeScanOrder: WarehouseOrder | null;
  alerts: { expired: number; nearExpiry: number; lowStock: number };
  vehicles?: Vehicle[];
  assumptions?: Assumptions;
  isRunning: boolean;
  onToggleFault: (robotId: string) => void;
  onSendCharge: (robotId: string) => void;
  onQuickInbound: () => void;
  onQuickOutbound: () => void;
  onOpenTransport: () => void;
}

const ROBOT_COLOR: Record<Robot['state'], string> = {
  idle: '#0B3D2E',
  busy: '#1B5E7A',
  charging: '#C6922B',
  fault: '#A62323',
};

const ROBOT_TRACK_BG: Record<Robot['state'], string> = {
  idle: '#EAF2EE',
  busy: '#E7F1F6',
  charging: '#FBF4E3',
  fault: '#FCECEC',
};

/** Clean vector snowflake emblem for cold-chain chamber */
function SvgSnowflake({
  cx,
  cy,
  r = 7,
  color = '#FFFFFF',
  opacity = 1,
}: {
  cx: number;
  cy: number;
  r?: number;
  color?: string;
  opacity?: number;
}) {
  return (
    <g
      transform={`translate(${cx}, ${cy})`}
      stroke={color}
      strokeWidth="1.4"
      strokeLinecap="round"
      opacity={opacity}
    >
      {[0, 60, 120].map((angle) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <line x1="0" y1={-r} x2="0" y2={r} />
          <line x1={-r * 0.28} y1={-r * 0.68} x2="0" y2={-r * 0.45} />
          <line x1={r * 0.28} y1={-r * 0.68} x2="0" y2={-r * 0.45} />
          <line x1={-r * 0.28} y1={r * 0.68} x2="0" y2={r * 0.45} />
          <line x1={r * 0.28} y1={r * 0.68} x2="0" y2={r * 0.45} />
        </g>
      ))}
    </g>
  );
}

interface ScannedSnapshot {
  orderId: string;
  orderCode: string;
  medicine: Medicine;
  quantity: number;
  shelfId: string;
  scanning: boolean;
}

export function WarehouseMap({
  t,
  robots,
  medicines,
  orders,
  activeScanOrder,
  alerts,
  vehicles,
  assumptions,
  isRunning,
  onToggleFault,
  onSendCharge,
  onQuickInbound,
  onQuickOutbound,
  onOpenTransport,
}: WarehouseMapProps) {
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  // Capture the active/most-recently scanned inbound medicine so its card stays visible cleanly
  const [scanSnapshot, setScanSnapshot] = useState<ScannedSnapshot | null>(null);
  const dismissTimerRef = useRef<number | null>(null);
  const activeScanRef = useRef<ScannedSnapshot | null>(null);

  useEffect(() => {
    if (activeScanOrder) {
      if (dismissTimerRef.current) {
        window.clearTimeout(dismissTimerRef.current);
        dismissTimerRef.current = null;
      }
      const med = medicines.find((m) => m.code === activeScanOrder.medicineCode);
      if (med) {
        const snap: ScannedSnapshot = {
          orderId: activeScanOrder.id,
          orderCode: activeScanOrder.code,
          medicine: med,
          quantity: activeScanOrder.quantity,
          shelfId: activeScanOrder.targetShelfId ?? med.shelfId,
          scanning: true,
        };
        activeScanRef.current = snap;
        setScanSnapshot(snap);
      }
    } else if (activeScanRef.current && activeScanRef.current.scanning) {
      const prevSnap = activeScanRef.current;
      const latestOrder = orders.find((o) => o.id === prevSnap.orderId);
      const completedSnap: ScannedSnapshot = {
        ...prevSnap,
        shelfId: latestOrder?.targetShelfId ?? prevSnap.shelfId,
        scanning: false,
      };
      activeScanRef.current = completedSnap;
      setScanSnapshot(completedSnap);
      dismissTimerRef.current = window.setTimeout(() => {
        activeScanRef.current = null;
        setScanSnapshot(null);
        dismissTimerRef.current = null;
      }, 6500);
    }
  }, [activeScanOrder, medicines, orders]);

  useEffect(() => {
    return () => {
      if (dismissTimerRef.current) {
        window.clearTimeout(dismissTimerRef.current);
      }
    };
  }, []);

  // Compute shelf stock sums for crisp visual fill indicators
  const shelfStock = new Map<string, number>();
  const shelfHasCold = new Map<string, boolean>();
  for (const med of medicines) {
    shelfStock.set(med.shelfId, (shelfStock.get(med.shelfId) ?? 0) + med.quantity);
    if (med.storageTemp === 'cold') {
      shelfHasCold.set(med.shelfId, true);
    }
  }

  const activeOrderShelves = new Set(
    orders
      .filter((o) => o.status === 'assigned' || o.status === 'inProgress')
      .map((o) => o.targetShelfId)
      .filter(Boolean) as string[],
  );

  return (
    <div className="space-y-4">
      {/* Compact Header & Quick Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#10211B]">
            {t.warehouse.title}
          </h1>
          <p className="text-[13.5px] text-[#435A51]">{t.warehouse.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onQuickInbound}
            className="h-9 px-4 rounded-lg bg-[#0B3D2E] text-[#FAF6EB] text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#082F23] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
          >
            <Box className="w-3.5 h-3.5 text-[#E4BE67]" />
            {t.warehouse.newInbound}
          </button>
          <button
            type="button"
            onClick={onQuickOutbound}
            className="h-9 px-4 rounded-lg bg-[#1B5E7A] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#144960] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
          >
            <Play className="w-3.5 h-3.5" />
            {t.warehouse.newOutbound}
          </button>
          <button
            type="button"
            onClick={onOpenTransport}
            className="h-9 px-4 rounded-lg bg-white border border-[#C9D6CE] text-[#10211B] text-[12.5px] font-medium inline-flex items-center gap-1.5 hover:bg-[#EAF2EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
          >
            <Truck className="w-3.5 h-3.5 text-[#0B3D2E]" />
            {t.warehouse.dispatchFleet}
          </button>
        </div>
      </div>

      {/* Main Split: Animated Warehouse SVG Canvas + Robot Status Sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-4 items-start">
        <div className="bg-white border border-[#D5E0D9] rounded-xl overflow-hidden shadow-xs relative">
          {/* Clean inline status legend row */}
          <div className="px-4 py-2.5 border-b border-[#E2EAE4] bg-[#F8FBF9] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#435A51]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {(['idle', 'busy', 'charging', 'fault'] as const).map((st) => (
                <span key={st} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: ROBOT_COLOR[st] }}
                  />
                  <span className="font-medium text-[#10211B]">{t.warehouse.robotStates[st]}</span>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <div
                role="group"
                aria-label="2D / 3D"
                className="inline-flex items-center p-0.5 rounded-lg bg-[#E6EFE9] border border-[#C9D6CE]"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('2d')}
                  className={`px-3 h-7 rounded-md text-[12px] font-bold cursor-pointer ${
                    viewMode === '2d'
                      ? 'bg-[#0B3D2E] text-[#FAF6EB] shadow-xs'
                      : 'text-[#435A51] hover:text-[#10211B]'
                  }`}
                >
                  {t.warehouse.view2d}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('3d')}
                  className={`px-3 h-7 rounded-md text-[12px] font-bold cursor-pointer ${
                    viewMode === '3d'
                      ? 'bg-[#0B3D2E] text-[#FAF6EB] shadow-xs'
                      : 'text-[#435A51] hover:text-[#10211B]'
                  }`}
                >
                  {t.warehouse.view3d}
                </button>
              </div>
              <span className="font-mono text-[11.5px] text-[#0B3D2E] font-medium inline-flex items-center gap-1.5">
                <ScanLine className={`w-3.5 h-3.5 ${activeScanOrder ? 'text-[#C6922B]' : 'text-[#5E736A]'}`} />
                {activeScanOrder
                  ? `${t.warehouse.scanningBox}: ${activeScanOrder.medicineCode}`
                  : t.warehouse.noScanActive}
              </span>
            </div>
          </div>

          {viewMode === '3d' ? (
            <Warehouse3DView
              t={t}
              robots={robots}
              medicines={medicines}
              orders={orders}
              activeScanOrder={activeScanOrder}
              vehicles={vehicles}
              assumptions={assumptions}
              isRunning={isRunning}
              onToggleFault={onToggleFault}
              onSendCharge={onSendCharge}
            />
          ) : (
          <div className="w-full overflow-x-auto bg-[#F4F8F5] relative">
            <svg
              viewBox={`0 0 ${WAREHOUSE_W} ${WAREHOUSE_H}`}
              className="w-full min-w-[700px] h-auto block"
              role="img"
              aria-label={t.warehouse.title}
            >
              <defs>
                {/* Soft sage architectural grid */}
                <pattern
                  id="floorGrid"
                  width="32"
                  height="32"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 32 0 L 0 0 0 32"
                    fill="none"
                    stroke="#DCE6DF"
                    strokeWidth="0.75"
                  />
                </pattern>
                {/* Subtle girih accent tile for corner perimeter */}
                <pattern
                  id="girihFrame"
                  width="32"
                  height="32"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 16 4 L 28 16 L 16 28 L 4 16 Z"
                    fill="none"
                    stroke="#C6922B"
                    strokeOpacity="0.14"
                    strokeWidth="0.8"
                  />
                  <circle cx="16" cy="16" r="2" fill="#0B3D2E" fillOpacity="0.06" />
                </pattern>
                {/* Subtle diagonal frost pattern for Cold Chamber */}
                <pattern
                  id="coldFrost"
                  width="24"
                  height="24"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 0 24 L 24 0"
                    stroke="#8BC0DF"
                    strokeOpacity="0.22"
                    strokeWidth="0.9"
                  />
                </pattern>
                {/* Laser glow gradient */}
                <linearGradient id="laserGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#EF4444" stopOpacity="0.05" />
                  <stop offset="50%" stopColor="#DC2626" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#EF4444" stopOpacity="0.05" />
                </linearGradient>
                <filter id="botShadow" x="-35%" y="-35%" width="170%" height="170%">
                  <feDropShadow
                    dx="0"
                    dy="2.5"
                    stdDeviation="2.8"
                    floodColor="#082F23"
                    floodOpacity="0.22"
                  />
                </filter>
                <filter id="laserGlow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="2" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Warehouse floor */}
              <rect width={WAREHOUSE_W} height={WAREHOUSE_H} fill="#F5F9F6" />
              <rect width={WAREHOUSE_W} height={WAREHOUSE_H} fill="url(#floorGrid)" />

              {/* Outer wall with subtle gold-emerald trim */}
              <rect
                x="14"
                y="14"
                width={WAREHOUSE_W - 28}
                height={WAREHOUSE_H - 28}
                rx="14"
                fill="none"
                stroke="#0B3D2E"
                strokeWidth="2.4"
                strokeOpacity="0.32"
              />
              <rect
                x="18"
                y="18"
                width={WAREHOUSE_W - 36}
                height={WAREHOUSE_H - 36}
                rx="11"
                fill="none"
                stroke="#C6922B"
                strokeWidth="1"
                strokeOpacity="0.45"
                strokeDasharray="10 6"
              />

              {/* Subtle guided robot aisles */}
              <g stroke="#DCE7E0" strokeWidth="30" strokeLinecap="round">
                <line x1="312" y1="154" x2="312" y2="458" />
                <line x1="720" y1="114" x2="720" y2="458" />
                <line x1="252" y1="154" x2="720" y2="154" />
                <line x1="312" y1="282" x2="720" y2="282" />
                <line x1="96" y1="412" x2="878" y2="412" />
              </g>
              {/* Crisp guide centerline along aisles */}
              <g
                stroke="#0B3D2E"
                strokeOpacity="0.16"
                strokeWidth="1.2"
                strokeDasharray="6 6"
                fill="none"
              >
                <line x1="312" y1="154" x2="312" y2="458" />
                <line x1="720" y1="114" x2="720" y2="458" />
                <line x1="252" y1="154" x2="720" y2="154" />
                <line x1="312" y1="282" x2="720" y2="282" />
                <line x1="96" y1="412" x2="878" y2="412" />
              </g>

              {/* Ambient storage zone frame */}
              <rect
                x="332"
                y="38"
                width="350"
                height="392"
                rx="10"
                fill="#FFFFFF"
                fillOpacity="0.65"
                stroke="#9AB3A5"
                strokeWidth="1.3"
                strokeDasharray="6 4"
              />
              <rect
                x="332"
                y="38"
                width="350"
                height="26"
                rx="9"
                fill="#E8F0EB"
              />
              <text
                x="346"
                y="55"
                fontSize="11.5"
                fontWeight="700"
                fill="#0B3D2E"
              >
                {t.warehouse.ambientZone}
              </text>

              {/* Cold Room (2–8 °C) — Distinct Cool Glacial Blue Chamber with Snowflakes */}
              <rect
                x="740"
                y="38"
                width="186"
                height="248"
                rx="10"
                fill="#E3F2FA"
                stroke="#1E6F9F"
                strokeWidth="2.2"
              />
              <rect
                x="742"
                y="70"
                width="182"
                height="214"
                rx="8"
                fill="url(#coldFrost)"
              />
              <rect
                x="740"
                y="38"
                width="186"
                height="34"
                rx="9"
                fill="#1E6F9F"
              />
              <SvgSnowflake cx={757} cy={55} r={7.5} color="#FFFFFF" />
              <text
                x="772"
                y="59"
                fontSize="11.5"
                fontWeight="700"
                fill="#FFFFFF"
              >
                {t.warehouse.coldRoom} · {t.warehouse.coldTemp}
              </text>
              {/* Decorative subtle frosted snowflakes inside chamber corners */}
              <g className="cold-glow-anim">
                <SvgSnowflake cx={906} cy={266} r={10} color="#1E6F9F" opacity={0.34} />
                <SvgSnowflake cx={764} cy={266} r={7} color="#1E6F9F" opacity={0.28} />
                <SvgSnowflake cx={832} cy={170} r={8.5} color="#1E6F9F" opacity={0.2} />
              </g>
              {/* Cold room door openings */}
              <rect x="736" y="128" width="8" height="44" fill="#E3F2FA" />
              <rect x="736" y="210" width="8" height="44" fill="#E3F2FA" />
              <line x1="740" y1="128" x2="740" y2="172" stroke="#1E6F9F" strokeWidth="1.5" strokeDasharray="3 3" />
              <line x1="740" y1="210" x2="740" y2="254" stroke="#1E6F9F" strokeWidth="1.5" strokeDasharray="3 3" />

              {/* Receiving Bay */}
              <rect
                x="32"
                y="58"
                width="94"
                height="122"
                rx="10"
                fill="#E8F1EC"
                stroke="#0B3D2E"
                strokeWidth="1.8"
              />
              <rect x="32" y="58" width="94" height="26" rx="9" fill="#0B3D2E" />
              <text
                x="79"
                y="75"
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="700"
                fill="#FAF6EB"
              >
                {t.warehouse.receiving}
              </text>
              {/* Wooden pallet + stacked inbound boxes */}
              <g transform={`translate(${RECEIVING_POINT.x - 10}, ${RECEIVING_POINT.y + 4})`}>
                <rect x="-24" y="-14" width="48" height="32" rx="3" fill="#FFFFFF" stroke="#B7C9BE" strokeWidth="1.2" />
                <rect x="-18" y="-9" width="16" height="16" rx="2.5" fill="#C6922B" fillOpacity="0.88" stroke="#0B3D2E" strokeWidth="1.2" />
                <rect x="2" y="-5" width="14" height="14" rx="2" fill="#0B3D2E" fillOpacity="0.85" />
                <line x1="-10" y1="-9" x2="-10" y2="7" stroke="#FAF6EB" strokeWidth="1" opacity="0.6" />
              </g>

              {/* Moving Conveyor Belt & Optical Laser Scanner */}
              <g>
                {/* Belt frame rails */}
                <line
                  x1={CONVEYOR_START.x}
                  y1={CONVEYOR_START.y}
                  x2={CONVEYOR_END.x}
                  y2={CONVEYOR_END.y}
                  stroke="#0B3D2E"
                  strokeWidth="32"
                  strokeLinecap="round"
                />
                {/* Metallic track surface */}
                <line
                  x1={CONVEYOR_START.x}
                  y1={CONVEYOR_START.y}
                  x2={CONVEYOR_END.x}
                  y2={CONVEYOR_END.y}
                  stroke="#1F3B32"
                  strokeWidth="24"
                  strokeLinecap="round"
                />
                {/* Animated belt tread stripes */}
                <line
                  x1={CONVEYOR_START.x}
                  y1={CONVEYOR_START.y}
                  x2={CONVEYOR_END.x}
                  y2={CONVEYOR_END.y}
                  stroke="#79A391"
                  strokeWidth="18"
                  strokeLinecap="butt"
                  className={isRunning ? 'conveyor-belt-anim' : undefined}
                  strokeDasharray="8 6"
                  opacity="0.72"
                />
                {/* Gold directional chevrons on belt */}
                {[136, 162, 214].map((cx) => (
                  <path
                    key={cx}
                    d={`M ${cx - 3} 115 L ${cx + 2} 120 L ${cx - 3} 125`}
                    fill="none"
                    stroke="#E4BE67"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.85"
                  />
                ))}

                {/* Optical Scanner Gantry Arch */}
                <rect
                  x="166"
                  y="84"
                  width="40"
                  height="72"
                  rx="6"
                  fill="#082F23"
                  stroke="#C6922B"
                  strokeWidth="1.6"
                />
                {/* Inner scanner viewport window */}
                <rect
                  x="173"
                  y="94"
                  width="26"
                  height="52"
                  rx="3"
                  fill="#102920"
                />

                {/* Parcel passing under scanner */}
                {activeScanOrder ? (
                  <g transform="translate(186, 120)">
                    <rect
                      x="-13"
                      y="-11"
                      width="26"
                      height="22"
                      rx="3"
                      fill={activeScanOrder.requiresCold ? '#1E6F9F' : '#C6922B'}
                      stroke="#FFFFFF"
                      strokeWidth="1.6"
                    />
                    {/* Barcode stripes on box top */}
                    <g stroke="#082F23" strokeWidth="1.2" opacity="0.65">
                      <line x1="-7" y1="-5" x2="-7" y2="5" />
                      <line x1="-3" y1="-5" x2="-3" y2="5" />
                      <line x1="0" y1="-5" x2="0" y2="5" />
                      <line x1="4" y1="-5" x2="4" y2="5" />
                      <line x1="7" y1="-5" x2="7" y2="5" />
                    </g>
                    {/* Sweeping red laser beam directly over box */}
                    <g className="scanner-laser-anim" filter="url(#laserGlow)">
                      <rect
                        x="-18"
                        y="-2"
                        width="36"
                        height="4"
                        fill="url(#laserGrad)"
                      />
                      <line
                        x1="-18"
                        y1="0"
                        x2="18"
                        y2="0"
                        stroke="#FF4D4F"
                        strokeWidth="1.8"
                      />
                    </g>
                  </g>
                ) : (
                  <line
                    x1="173"
                    y1="120"
                    x2="199"
                    y2="120"
                    stroke="#C6922B"
                    strokeWidth="1.4"
                    strokeDasharray="3 3"
                    opacity="0.6"
                  />
                )}

                <text
                  x="186"
                  y="174"
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="#0B3D2E"
                >
                  {t.warehouse.scanner}
                </text>
                <text
                  x="180"
                  y="74"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="600"
                  fill="#435A51"
                >
                  {t.warehouse.conveyor}
                </text>
              </g>

              {/* Loading Bay (Outbound) */}
              <rect
                x="786"
                y="402"
                width="140"
                height="116"
                rx="10"
                fill="#EAF2F6"
                stroke="#1B5E7A"
                strokeWidth="1.8"
              />
              <rect x="786" y="402" width="140" height="26" rx="9" fill="#1B5E7A" />
              <text
                x="856"
                y="419"
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="700"
                fill="#FFFFFF"
              >
                {t.warehouse.loadingBay}
              </text>
              {/* Outbound dock bay rectangle */}
              <rect
                x={LOADING_BAY_POINT.x - 42}
                y={LOADING_BAY_POINT.y - 16}
                width="62"
                height="36"
                rx="5"
                fill="#1B5E7A"
                opacity="0.14"
                stroke="#1B5E7A"
                strokeWidth="1.4"
                strokeDasharray="5 3"
              />
              <path
                d={`M ${LOADING_BAY_POINT.x - 19} ${LOADING_BAY_POINT.y + 2} L ${LOADING_BAY_POINT.x - 2} ${LOADING_BAY_POINT.y + 2} M ${LOADING_BAY_POINT.x - 8} ${LOADING_BAY_POINT.y - 4} L ${LOADING_BAY_POINT.x - 2} ${LOADING_BAY_POINT.y + 2} L ${LOADING_BAY_POINT.x - 8} ${LOADING_BAY_POINT.y + 8}`}
                stroke="#1B5E7A"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Charging Station Docks (Gold theme) */}
              <rect
                x="44"
                y="416"
                width="274"
                height="102"
                rx="10"
                fill="#FBF4E3"
                stroke="#C6922B"
                strokeWidth="1.6"
              />
              <rect x="44" y="416" width="274" height="22" rx="9" fill="#EFE0B9" />
              <text
                x="58"
                y="431"
                fontSize="10.5"
                fontWeight="700"
                fill="#7D560D"
              >
                {t.warehouse.chargingDock}
              </text>
              {CHARGING_DOCKS.map((dock) => (
                <g key={dock.id} transform={`translate(${dock.point.x}, ${dock.point.y})`}>
                  <rect
                    x="-22"
                    y="-16"
                    width="44"
                    height="32"
                    rx="6"
                    fill="#FFFFFF"
                    stroke="#C6922B"
                    strokeWidth="1.3"
                  />
                  {/* Tiny lightning bolt pad icon */}
                  <path
                    d="M 1 -7 L -4 1 H 0 L -1 7 L 4 -1 H 0 Z"
                    fill="#C6922B"
                    fillOpacity="0.45"
                  />
                  <text
                    y="30"
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="700"
                    fill="#7D560D"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {dock.id}
                  </text>
                </g>
              ))}

              {/* Warehouse Shelves */}
              {SHELVES.map((shelf) => {
                const qty = shelfStock.get(shelf.id) ?? 0;
                const fillPct = Math.min(1, qty / shelf.capacity);
                const isCold = shelf.zone === 'cold' || shelfHasCold.get(shelf.id);
                const isActive = activeOrderShelves.has(shelf.id);

                return (
                  <g key={shelf.id}>
                    {/* Shelf shadow base */}
                    <rect
                      x={shelf.x + 1}
                      y={shelf.y + 2}
                      width={shelf.w}
                      height={shelf.h}
                      rx="6"
                      fill="#0B3D2E"
                      fillOpacity="0.06"
                    />
                    <rect
                      x={shelf.x}
                      y={shelf.y}
                      width={shelf.w}
                      height={shelf.h}
                      rx="6"
                      fill={isCold ? '#F4FAFE' : '#FFFFFF'}
                      stroke={
                        isActive
                          ? '#C6922B'
                          : isCold
                            ? '#1E6F9F'
                            : '#8FA899'
                      }
                      strokeWidth={isActive ? 2.6 : 1.3}
                    />
                    {/* Rack top divider strip */}
                    <rect
                      x={shelf.x}
                      y={shelf.y}
                      width={shelf.w}
                      height="6"
                      rx="3"
                      fill={
                        isActive
                          ? '#C6922B'
                          : isCold
                            ? '#1E6F9F'
                            : '#0B3D2E'
                      }
                      fillOpacity={isActive ? 0.95 : isCold ? 0.85 : 0.72}
                    />
                    {/* Fill bar along bottom of shelf */}
                    <rect
                      x={shelf.x + 6}
                      y={shelf.y + shelf.h - 11}
                      width={shelf.w - 12}
                      height="5"
                      rx="2.5"
                      fill={isCold ? '#D2E7F4' : '#DFE9E2'}
                    />
                    <rect
                      x={shelf.x + 6}
                      y={shelf.y + shelf.h - 11}
                      width={Math.max(4, (shelf.w - 12) * fillPct)}
                      height="5"
                      rx="2.5"
                      fill={isCold ? '#1E6F9F' : '#0B3D2E'}
                    />
                    <text
                      x={shelf.x + 8}
                      y={shelf.y + 24}
                      fontSize="12"
                      fontWeight="700"
                      fill={isCold ? '#144F73' : '#0B3D2E'}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {shelf.label}
                    </text>
                    <text
                      x={shelf.x + shelf.w - 8}
                      y={shelf.y + 24}
                      textAnchor="end"
                      fontSize="10.5"
                      fontWeight="600"
                      fill="#435A51"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {qty}
                    </text>
                  </g>
                );
              })}

              {/* Planned route preview lines for moving robots */}
              {robots.map((robot) => {
                if (robot.waypoints.length === 0) return null;
                const d = [
                  `M ${robot.x} ${robot.y}`,
                  ...robot.waypoints.map((p) => `L ${p.x} ${p.y}`),
                ].join(' ');
                return (
                  <path
                    key={`route-${robot.id}`}
                    d={d}
                    fill="none"
                    stroke={ROBOT_COLOR[robot.state]}
                    strokeWidth="2.2"
                    strokeDasharray="6 4"
                    opacity="0.52"
                  />
                );
              })}

              {/* 4 Animated Autonomous Robots — Rich Chassis Shape */}
              {robots.map((robot) => {
                const color = ROBOT_COLOR[robot.state];
                const carrying =
                  robot.task &&
                  (robot.task.phase === 'toDrop' || robot.task.phase === 'dropping');
                const shortNum = robot.id.replace('R-', '');
                const battPct = Math.max(0, Math.min(100, robot.battery));
                const battColor =
                  battPct < 25 ? '#A62323' : battPct < 50 ? '#C6922B' : '#1F8A5F';

                return (
                  <g
                    key={robot.id}
                    transform={`translate(${robot.x}, ${robot.y})`}
                    filter="url(#botShadow)"
                  >
                    {/* Collision-avoidance yield halo */}
                    {robot.holdingForCollision && (
                      <circle
                        r="26"
                        fill="#C6922B"
                        fillOpacity="0.16"
                        stroke="#C6922B"
                        strokeWidth="1.6"
                        strokeDasharray="4 3"
                      />
                    )}

                    {/* Left & right rubber wheels */}
                    <rect x="-18.5" y="-11" width="4" height="9" rx="1.5" fill="#10211B" />
                    <rect x="-18.5" y="2" width="4" height="9" rx="1.5" fill="#10211B" />
                    <rect x="14.5" y="-11" width="4" height="9" rx="1.5" fill="#10211B" />
                    <rect x="14.5" y="2" width="4" height="9" rx="1.5" fill="#10211B" />

                    {/* Sleek autonomous robot body */}
                    <rect
                      x="-15.5"
                      y="-15.5"
                      width="31"
                      height="31"
                      rx="9"
                      fill="#FFFFFF"
                      stroke={color}
                      strokeWidth="2.8"
                    />
                    {/* Inner colored dome plate */}
                    <rect
                      x="-11.5"
                      y="-11.5"
                      width="23"
                      height="23"
                      rx="6"
                      fill={color}
                    />
                    {/* Glowing front sensor visor */}
                    <rect
                      x="-7"
                      y="-14.5"
                      width="14"
                      height="2.8"
                      rx="1.4"
                      fill={robot.state === 'fault' ? '#FCA5A5' : '#E4BE67'}
                    />

                    {/* Robot number inside chassis */}
                    <text
                      y="3.5"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="#FAF6EB"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {shortNum}
                    </text>

                    {/* Carried medicine parcel on top of robot */}
                    {carrying && robot.task && (
                      <g transform="translate(0, -22)">
                        <rect
                          x="-11"
                          y="-9"
                          width="22"
                          height="15"
                          rx="3"
                          fill={robot.task.storageTemp === 'cold' ? '#1E6F9F' : '#C6922B'}
                          stroke="#FFFFFF"
                          strokeWidth="1.5"
                        />
                        <line x1="-6" y1="-1.5" x2="6" y2="-1.5" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.7" />
                        {robot.task.storageTemp === 'cold' && (
                          <circle cx="0" cy="-1.5" r="2.2" fill="#FFFFFF" />
                        )}
                      </g>
                    )}

                    {/* Compact label & battery bar beneath robot */}
                    <g transform="translate(0, 19)">
                      <rect
                        x="-22"
                        y="0"
                        width="44"
                        height="17"
                        rx="4"
                        fill="#082F23"
                        fillOpacity="0.92"
                      />
                      <text
                        x="0"
                        y="9.5"
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="600"
                        fill="#FAF6EB"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {robot.id}
                      </text>
                      {/* Battery mini bar inside pill */}
                      <rect x="-17" y="12" width="34" height="2.8" rx="1.4" fill="#2A5446" />
                      <rect
                        x="-17"
                        y="12"
                        width={Math.max(2, (34 * battPct) / 100)}
                        height="2.8"
                        rx="1.4"
                        fill={battColor}
                      />
                    </g>
                  </g>
                );
              })}
            </svg>

            {/* Post-Scan Medicine Readout Overlay Card */}
            {scanSnapshot && (
              <div
                className="scan-card-enter sm:absolute sm:bottom-3 sm:left-3 sm:max-w-[340px] m-3 sm:m-0 bg-white/95 backdrop-blur-sm border border-[#C6922B] rounded-xl shadow-lg p-3.5"
                role="status"
                aria-live="polite"
              >
                <div className="flex items-start gap-3">
                  <MedicineFormEmblem
                    form={scanSnapshot.medicine.form}
                    cold={scanSnapshot.medicine.storageTemp === 'cold'}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#9A6D14]">
                        <ScanLine className="w-3.5 h-3.5" />
                        {scanSnapshot.scanning
                          ? t.warehouse.scanningBox
                          : t.warehouse.scanner}
                        <span className="text-[#C9D6CE]">·</span>
                        <span className="font-mono text-[#0B3D2E]">{scanSnapshot.orderCode}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setScanSnapshot(null)}
                        className="p-0.5 rounded text-[#5E736A] hover:text-[#10211B] hover:bg-[#EAF2EE] cursor-pointer"
                        aria-label={t.medicines.card.close}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[14.5px] font-bold text-[#10211B] leading-snug mt-0.5 truncate">
                      {scanSnapshot.medicine.name}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11.5px] text-[#435A51] font-mono">
                      <span>{scanSnapshot.medicine.code}</span>
                      <span className="text-[#C9D6CE]">·</span>
                      <span>{scanSnapshot.medicine.expiryDate}</span>
                      <span className="text-[#C9D6CE]">·</span>
                      <span className="font-semibold text-[#0B3D2E]">
                        {scanSnapshot.shelfId}
                      </span>
                      <span className="text-[#C9D6CE]">·</span>
                      <span>×{scanSnapshot.quantity}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11.5px]">
                      <span className="text-[#435A51]">
                        {t.medicines.forms[scanSnapshot.medicine.form]}
                      </span>
                      <span className="text-[#C9D6CE]">·</span>
                      <span
                        className={
                          scanSnapshot.medicine.storageTemp === 'cold'
                            ? 'text-[#1E6F9F] font-semibold inline-flex items-center gap-1'
                            : 'text-[#435A51]'
                        }
                      >
                        {scanSnapshot.medicine.storageTemp === 'cold' && (
                          <Snowflake className="w-3 h-3" />
                        )}
                        {scanSnapshot.medicine.tempRange}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
          )}
        </div>

        {/* Right Side: Alerts & Robot Fleet Controls (with subtle girih surface) */}
        <div className="space-y-3">
          {/* Active Alerts Card */}
          <div className="girih-light-bg border border-[#D5E0D9] rounded-xl p-4">
            <h2 className="text-[13.5px] font-bold text-[#10211B] mb-3 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#C6922B]" />
              {t.warehouse.activeAlerts}
            </h2>
            <div className="space-y-2 text-[13px]">
              <div className="flex items-center justify-between py-1.5 border-b border-[#DDE6DF]">
                <span className="text-[#8E1C1C] font-medium">
                  {t.warehouse.expiredBlocked}
                </span>
                <span className="font-mono font-bold text-[#8E1C1C] tabular-nums">
                  {alerts.expired}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-[#DDE6DF]">
                <span className="text-[#8F600B] font-medium">
                  {t.warehouse.nearExpiryCount}
                </span>
                <span className="font-mono font-bold text-[#8F600B] tabular-nums">
                  {alerts.nearExpiry}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#2F473E] font-medium">
                  {t.warehouse.lowStockCount}
                </span>
                <span className="font-mono font-bold text-[#0B3D2E] tabular-nums">
                  {alerts.lowStock}
                </span>
              </div>
            </div>
          </div>

          {/* 4 Robot Status Cards */}
          <div className="bg-white border border-[#D5E0D9] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5ECE7]">
              <h2 className="text-[13.5px] font-bold text-[#10211B]">
                {t.warehouse.robotsTitle} (4)
              </h2>
              <span className="w-6 h-0.5 bg-[#C6922B] rounded-full" aria-hidden="true" />
            </div>

            {robots.map((robot) => {
              const color = ROBOT_COLOR[robot.state];
              const trackBg = ROBOT_TRACK_BG[robot.state];
              return (
                <div
                  key={robot.id}
                  className="pt-3 border-t border-[#EAF0EC] first:border-t-0 first:pt-0 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-6 h-6 rounded-md text-[10px] font-mono font-bold flex items-center justify-center shrink-0 text-white"
                        style={{ backgroundColor: color }}
                      >
                        {robot.id.replace('R-', '')}
                      </span>
                      <span className="font-mono text-[13px] font-bold text-[#10211B]">
                        {robot.id}
                      </span>
                      <span
                        className="text-[12px] font-semibold"
                        style={{ color }}
                      >
                        {t.warehouse.robotStates[robot.state]}
                      </span>
                    </div>
                    <span className="font-mono text-[12px] font-semibold text-[#10211B] tabular-nums">
                      {Math.round(robot.battery)}%
                    </span>
                  </div>

                  {/* Battery bar */}
                  <div
                    className="h-2 w-full rounded-full overflow-hidden"
                    style={{ backgroundColor: trackBg }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: `${Math.max(0, Math.min(100, robot.battery))}%`,
                        backgroundColor: robot.battery < 25 ? '#A62323' : color,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[12px] text-[#435A51]">
                    <span className="truncate">
                      {robot.holdingForCollision
                        ? t.warehouse.yielding
                        : robot.task
                          ? robot.task.medicineName
                          : `${t.warehouse.completed}: ${robot.tasksCompleted}`}
                    </span>
                    {robot.task?.storageTemp === 'cold' && (
                      <Snowflake className="w-3.5 h-3.5 text-[#1E6F9F] shrink-0 ml-1" />
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onToggleFault(robot.id)}
                      className={`text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:underline ${
                        robot.state === 'fault'
                          ? 'text-[#0B3D2E]'
                          : 'text-[#A62323]'
                      }`}
                    >
                      <Wrench className="w-3 h-3" />
                      {robot.state === 'fault'
                        ? t.warehouse.repairRobot
                        : t.warehouse.triggerFault}
                    </button>
                    <span className="text-[#C9D6CE]" aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => onSendCharge(robot.id)}
                      disabled={robot.state === 'fault' || robot.state === 'charging'}
                      className="text-[12px] font-semibold inline-flex items-center gap-1 text-[#8F600B] hover:underline disabled:opacity-40 cursor-pointer disabled:cursor-default"
                    >
                      {robot.state === 'charging' ? (
                        <BatteryCharging className="w-3 h-3" />
                      ) : (
                        <Zap className="w-3 h-3" />
                      )}
                      {t.warehouse.sendCharge}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

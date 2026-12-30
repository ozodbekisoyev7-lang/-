import type { MedicineForm } from '../types/pharma';

/** Subtle 8-point star (Rub el Hizb / Girih) brand mark */
export function GirihBrandMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="8"
        y="8"
        width="20"
        height="20"
        rx="2"
        stroke="#C6922B"
        strokeWidth="1.8"
        fill="#082F23"
      />
      <rect
        x="8"
        y="8"
        width="20"
        height="20"
        rx="2"
        transform="rotate(45 18 18)"
        stroke="#E4BE67"
        strokeWidth="1.5"
        fill="#0B3D2E"
        fillOpacity="0.88"
      />
      {/* Clean medical cross inside the star */}
      <path
        d="M18 12.2v11.6M12.2 18h11.6"
        stroke="#F6F0DF"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Delicate corner Girih ornament for framed sections/maps */
export function GirihCornerMark({
  className = 'w-8 h-8',
  flipX = false,
  flipY = false,
  stroke = '#C6922B',
}: {
  className?: string;
  flipX?: boolean;
  flipY?: boolean;
  stroke?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      style={{
        transform: `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})`,
      }}
      aria-hidden="true"
    >
      <path
        d="M2 30V10L10 2H30"
        stroke={stroke}
        strokeWidth="1.2"
        strokeOpacity="0.55"
      />
      <path
        d="M6 24V12L12 6H24"
        stroke={stroke}
        strokeWidth="0.9"
        strokeOpacity="0.35"
      />
      <rect
        x="7"
        y="7"
        width="5"
        height="5"
        transform="rotate(45 9.5 9.5)"
        stroke={stroke}
        strokeWidth="1"
        strokeOpacity="0.55"
      />
    </svg>
  );
}

/**
 * Distinct pharmaceutical form illustrations (tablet, capsule, ampoule, syrup)
 * rendered as clean vector emblems for medicine cards, tables, and scanner popup.
 */
export function MedicineFormEmblem({
  form,
  cold = false,
  size = 'md',
}: {
  form: MedicineForm;
  cold?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dim =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';
  const bgClass = cold
    ? 'bg-gradient-to-br from-[#DDF2FD] to-[#BAE6FD] border-[#0284C7]/60 shadow-[0_3px_10px_-2px_rgba(2,132,199,0.28)]'
    : form === 'tablet'
      ? 'bg-gradient-to-br from-[#E2F7EB] to-[#BBF7D0] border-[#16A34A]/55 shadow-[0_3px_10px_-2px_rgba(22,163,74,0.25)]'
      : form === 'capsule'
        ? 'bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] border-[#D97706]/55 shadow-[0_3px_10px_-2px_rgba(217,119,6,0.25)]'
        : form === 'ampoule'
          ? 'bg-gradient-to-br from-[#E0F2FE] to-[#BAE6FD] border-[#0369A1]/55 shadow-[0_3px_10px_-2px_rgba(3,105,161,0.25)]'
          : 'bg-gradient-to-br from-[#FCE7F3] to-[#FBCFE8] border-[#BE185D]/45 shadow-[0_3px_10px_-2px_rgba(190,24,93,0.22)]';

  const primary = cold
    ? '#0369A1'
    : form === 'tablet'
      ? '#0F6B3A'
      : form === 'capsule'
        ? '#B45309'
        : form === 'ampoule'
          ? '#075985'
          : '#9D174D';
  const accent = cold
    ? '#0EA5E9'
    : form === 'tablet'
      ? '#16A34A'
      : form === 'capsule'
        ? '#D97706'
        : form === 'ampoule'
          ? '#0284C7'
          : '#DB2777';

  return (
    <div
      className={`${dim} rounded-full border-2 flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 ${bgClass}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 36 36" fill="none" className="w-[68%] h-[68%]">
        {form === 'tablet' && (
          <g>
            {/* Scored round tablet */}
            <circle cx="15" cy="19" r="9" fill="#FFFFFF" stroke={primary} strokeWidth="2.1" />
            <line x1="9" y1="19" x2="21" y2="19" stroke={accent} strokeWidth="1.9" strokeLinecap="round" />
            {/* Second angled tablet */}
            <circle cx="24" cy="13" r="6" fill={accent} fillOpacity="0.22" stroke={primary} strokeWidth="1.8" />
            <line x1="20.5" y1="10.5" x2="27.5" y2="15.5" stroke={primary} strokeWidth="1.4" strokeLinecap="round" />
          </g>
        )}

        {form === 'capsule' && (
          <g transform="rotate(-35 18 18)">
            <rect x="6" y="12" width="24" height="12" rx="6" fill="#FFFFFF" stroke={primary} strokeWidth="2" />
            <path
              d="M18 12 H24 A6 6 0 0 1 24 24 H18 Z"
              fill={accent}
              fillOpacity="0.92"
              stroke={primary}
              strokeWidth="1.8"
            />
            <line x1="18" y1="12" x2="18" y2="24" stroke={primary} strokeWidth="1.8" />
            <line x1="10" y1="15.5" x2="14.5" y2="15.5" stroke={primary} strokeOpacity="0.35" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        )}

        {form === 'ampoule' && (
          <g>
            {/* Glass ampoule body */}
            <path
              d="M15 6 H21 L20.2 11.5 L23.5 16.5 V28.5 C23.5 29.9 22.4 31 21 31 H15 C13.6 31 12.5 29.9 12.5 28.5 V16.5 L15.8 11.5 Z"
              fill="#FFFFFF"
              stroke={primary}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Liquid inside */}
            <path
              d="M13.5 22 H22.5 V28.2 C22.5 29.2 21.8 30 20.8 30 H15.2 C14.2 30 13.5 29.2 13.5 28.2 Z"
              fill={accent}
              fillOpacity="0.82"
            />
            {/* Snap-off neck ring */}
            <line x1="14.8" y1="11.5" x2="21.2" y2="11.5" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
            <line x1="16" y1="18.5" x2="16" y2="27" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
          </g>
        )}

        {form === 'syrup' && (
          <g>
            {/* Cap */}
            <rect x="13" y="5" width="10" height="4.5" rx="1.2" fill={primary} />
            {/* Bottle neck + body */}
            <path
              d="M15 9.5 H21 V12.5 L25 16 V28.5 C25 29.9 23.9 31 22.5 31 H13.5 C12.1 31 11 29.9 11 28.5 V16 L15 12.5 Z"
              fill="#FFFFFF"
              stroke={primary}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Label band */}
            <rect x="12" y="19" width="12" height="7" fill={accent} fillOpacity="0.28" />
            <path d="M18 20.5v4M16 22.5h4" stroke={primary} strokeWidth="1.6" strokeLinecap="round" />
            {/* Liquid shimmer */}
            <rect x="12" y="27" width="12" height="3" rx="0.8" fill={accent} fillOpacity="0.82" />
          </g>
        )}
      </svg>
    </div>
  );
}

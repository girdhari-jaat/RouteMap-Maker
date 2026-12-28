import React from 'react';
import { LineKind, SymbolKind } from '../../types/map';
import { LINE_PRESETS } from '../../constants/template';

export const SymbolSvg: React.FC<{ kind: SymbolKind; size?: number }> = ({
  kind,
  size = 24,
}) => {
  switch (kind) {
    case 'house_hold':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <path
            d="M4 15L16 5L28 15"
            stroke="#b87344"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x="7"
            y="14"
            width="18"
            height="13"
            fill="#fff8f1"
            stroke="#b87344"
            strokeWidth="1.8"
          />
          <rect x="13" y="19" width="6" height="8" fill="#fff8f1" stroke="#b87344" strokeWidth="1.5" />
          <rect x="20" y="17" width="3" height="3" fill="#fff8f1" stroke="#b87344" strokeWidth="1.2" />
          <rect x="9" y="17" width="3" height="3" fill="#fff8f1" stroke="#b87344" strokeWidth="1.2" />
        </svg>
      );

    case 'settlement':
      return (
        <svg width={size} height={size} viewBox="0 0 36 28" fill="none">
          {/* back left house */}
          <path d="M2 15L9 9L16 15" stroke="#b87344" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="4" y="14" width="10" height="8" fill="#fdecd8" stroke="#b87344" strokeWidth="1.2" />
          {/* back right house */}
          <path d="M20 15L27 9L34 15" stroke="#b87344" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="22" y="14" width="10" height="8" fill="#fdecd8" stroke="#b87344" strokeWidth="1.2" />
          {/* center front house */}
          <path d="M9 19L18 11L27 19" stroke="#b87344" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="11" y="18" width="14" height="8" fill="#fff8f1" stroke="#b87344" strokeWidth="1.4" />
          <rect x="16" y="21" width="4" height="5" stroke="#b87344" strokeWidth="1.2" />
        </svg>
      );

    case 'cvs':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="14" fill="#7f4ca5" />
          {/* center person */}
          <circle cx="16" cy="10.5" r="2.6" fill="#fff" />
          <path d="M12.5 22v-5.5a3.5 3.5 0 0 1 7 0V22" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
          {/* left person */}
          <circle cx="9.5" cy="12.5" r="2" fill="#fff" />
          <path d="M7 22v-4.2a2.5 2.5 0 0 1 4.2-1.8" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
          {/* right person */}
          <circle cx="22.5" cy="12.5" r="2" fill="#fff" />
          <path d="M25 22v-4.2a2.5 2.5 0 0 0-4.2-1.8" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'shop':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <rect x="3" y="3" width="26" height="26" rx="4" fill="#1d4ed8" />
          <path
            d="M7 10h3l2.2 9.5h10l2-6.5H11"
            stroke="#fff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="13.5" cy="23.5" r="1.8" fill="#fff" />
          <circle cx="21" cy="23.5" r="1.8" fill="#fff" />
        </svg>
      );

    case 'mosque':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          {/* base */}
          <rect x="6" y="18" width="20" height="10" fill="#111827" />
          {/* left minaret */}
          <rect x="5" y="7" width="3.2" height="21" fill="#111827" />
          <path d="M4.5 7L6.6 3.5L8.7 7Z" fill="#111827" />
          {/* right minaret */}
          <rect x="23.8" y="7" width="3.2" height="21" fill="#111827" />
          <path d="M23.3 7L25.4 3.5L27.5 7Z" fill="#111827" />
          {/* central dome */}
          <path d="M10 18c0-5 2.5-8 6-9.5 3.5 1.5 6 4.5 6 9.5H10Z" fill="#111827" />
          <line x1="16" y1="6" x2="16" y2="9" stroke="#111827" strokeWidth="1.5" />
          {/* white arch door */}
          <path d="M13.8 28v-4.2a2.2 2.2 0 0 1 4.4 0V28h-4.4Z" fill="#fff" />
        </svg>
      );

    case 'dargah':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          {/* pillars */}
          <rect x="5" y="6" width="2.8" height="22" fill="#111827" />
          <rect x="24.2" y="6" width="2.8" height="22" fill="#111827" />
          {/* top bar / canopy */}
          <rect x="5" y="11" width="22" height="3.2" fill="#111827" />
          {/* dome/arch */}
          <path d="M10 11c0-3 2.5-5 6-5s6 2 6 5H10Z" fill="#111827" />
          {/* tomb inside */}
          <rect x="11" y="21" width="10" height="7" fill="#111827" />
          <rect x="12.5" y="18.5" width="7" height="3" fill="#111827" />
          {/* flags */}
          <path d="M6.4 6L6.4 3L10 4.5L6.4 6Z" fill="#16803c" />
          <path d="M25.6 6L25.6 3L29 4.5L25.6 6Z" fill="#16803c" />
        </svg>
      );

    case 'temple':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          {/* stepped shikhara spire */}
          <path
            d="M7 27V18L11 14L13.5 9L16 5.5L18.5 9L21 14L25 18V27H7Z"
            fill="#fef2f2"
            stroke="#dc2626"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="16" y1="2" x2="16" y2="5.5" stroke="#dc2626" strokeWidth="1.8" />
          <path d="M16 2.5L21 4L16 5.2Z" fill="#dc2626" />
          <path d="M13 27v-5a3 3 0 0 1 6 0v5" fill="#dc2626" />
          <line x1="9" y1="18" x2="23" y2="18" stroke="#dc2626" strokeWidth="1.4" />
        </svg>
      );

    case 'school':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <path d="M4 15L15 7L26 15" stroke="#111827" strokeWidth="2" strokeLinejoin="round" />
          <rect x="7" y="14" width="16" height="13" fill="#fff" stroke="#111827" strokeWidth="1.8" />
          <text x="15" y="24" textAnchor="middle" fill="#111827" fontSize="11" fontWeight="700" fontFamily="DM Sans, sans-serif">
            S
          </text>
          {/* green flag */}
          <line x1="25" y1="6" x2="25" y2="15" stroke="#111827" strokeWidth="1.5" />
          <path d="M25 6L30.5 8L25 10.5Z" fill="#16803c" />
        </svg>
      );

    case 'health_house':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          {/* crescent & star above roof */}
          <path
            d="M19.5 4.2a4.6 4.6 0 1 0 0 7.2 3.8 3.8 0 1 1 0-7.2Z"
            fill="#111827"
          />
          <circle cx="19.5" cy="7.8" r="1.2" fill="#dc2626" />
          {/* house */}
          <path d="M4 17L16 9L28 17" stroke="#111827" strokeWidth="2" strokeLinejoin="round" />
          <rect x="7" y="16" width="18" height="11" fill="#fff" stroke="#111827" strokeWidth="1.8" />
          <path d="M13 27v-6h6v6" stroke="#111827" strokeWidth="1.6" />
        </svg>
      );

    case 'mmp':
      return (
        <svg width={size} height={size} viewBox="0 0 36 28" fill="none">
          <ellipse
            cx="18"
            cy="14"
            rx="15"
            ry="11"
            fill="#fff"
            stroke="#1d4ed8"
            strokeWidth="1.6"
            strokeDasharray="3 2"
          />
          <path d="M18 5L11 16H25L18 5Z" fill="#ea7a1f" fillOpacity="0.85" stroke="#b87344" strokeWidth="1" />
          <text
            x="18"
            y="22.5"
            textAnchor="middle"
            fill="#1d3c78"
            fontSize="7"
            fontWeight="700"
            fontFamily="DM Sans, sans-serif"
          >
            MMP
          </text>
        </svg>
      );

    case 'start_house':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="13.5" fill="#1129c6" />
          <path
            d="M8.5 16h12.5M16.5 10.5l5.5 5.5-5.5 5.5"
            stroke="#fff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'end_house':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="13" fill="#fff" stroke="#7f4ca5" strokeWidth="2.5" />
          <circle cx="16" cy="16" r="8" fill="#fff" stroke="#7f4ca5" strokeWidth="2" />
          <circle cx="16" cy="16" r="3" fill="#7f4ca5" />
        </svg>
      );

    case 'tree':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <rect x="14.2" y="19" width="3.6" height="9" fill="#8b5a2b" />
          <circle cx="16" cy="13" r="7.5" fill="#4ade80" fillOpacity="0.65" stroke="#16803c" strokeWidth="1.6" />
          <circle cx="11.5" cy="15.5" r="4.5" fill="#4ade80" fillOpacity="0.65" stroke="#16803c" strokeWidth="1.4" />
          <circle cx="20.5" cy="15.5" r="4.5" fill="#4ade80" fillOpacity="0.65" stroke="#16803c" strokeWidth="1.4" />
        </svg>
      );

    case 'water_tank':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <line x1="10" y1="15" x2="8" y2="28" stroke="#1d4ed8" strokeWidth="2" />
          <line x1="22" y1="15" x2="24" y2="28" stroke="#1d4ed8" strokeWidth="2" />
          <line x1="9" y1="22" x2="23" y2="22" stroke="#1d4ed8" strokeWidth="1.4" />
          <rect x="7" y="6" width="18" height="10" rx="2" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.8" />
          <ellipse cx="16" cy="6" rx="9" ry="2.2" fill="#93c5fd" stroke="#1d4ed8" strokeWidth="1.4" />
        </svg>
      );

    case 'madarsa':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <path d="M5 16L16 8L27 16" stroke="#166534" strokeWidth="2" strokeLinejoin="round" />
          <path d="M12.5 11.5C12.5 8.5 14 7 16 6C18 7 19.5 8.5 19.5 11.5" fill="#166534" />
          <rect x="7" y="15" width="18" height="12" fill="#f0fdf4" stroke="#166534" strokeWidth="1.8" />
          <text
            x="16"
            y="24.5"
            textAnchor="middle"
            fill="#166534"
            fontSize="10.5"
            fontWeight="700"
            fontFamily="DM Sans, sans-serif"
          >
            M
          </text>
          <line x1="16" y1="3" x2="16" y2="6" stroke="#166534" strokeWidth="1.5" />
        </svg>
      );

    case 'health_facility':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <rect x="5" y="10" width="22" height="17" rx="2" fill="#fef2f2" stroke="#1e3a8a" strokeWidth="1.8" />
          <rect x="10" y="5" width="12" height="6" rx="1" fill="#1e3a8a" />
          <path d="M16 14v8M12 18h8" stroke="#dc2626" strokeWidth="3" strokeLinecap="round" />
          <text
            x="16"
            y="9.7"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="4.8"
            fontWeight="700"
            fontFamily="DM Sans, sans-serif"
          >
            TSC
          </text>
        </svg>
      );

    case 'brick_kiln':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          {/* Smoke puffs */}
          <circle cx="19" cy="4.5" r="2" fill="#94a3b8" fillOpacity="0.65" />
          <circle cx="22.5" cy="3" r="1.5" fill="#94a3b8" fillOpacity="0.5" />
          {/* Tapered chimney */}
          <path d="M13.5 18L14.8 6.5H17.2L18.5 18H13.5Z" fill="#9a3412" stroke="#7c2d12" strokeWidth="1.2" />
          {/* Oval brick kiln base */}
          <ellipse cx="16" cy="23" rx="12" ry="5.5" fill="#fde68a" stroke="#9a3412" strokeWidth="1.8" />
          <path d="M7 22.5H25M10 25.5H22" stroke="#b45309" strokeWidth="1.1" />
        </svg>
      );

    case 'garden':
      return (
        <svg width={size} height={size} viewBox="0 0 36 28" fill="none">
          <rect
            x="2.5"
            y="4"
            width="31"
            height="20"
            rx="6"
            fill="#dcfce7"
            stroke="#16a34a"
            strokeWidth="1.6"
            strokeDasharray="3 2"
          />
          <circle cx="11" cy="14" r="4.2" fill="#4ade80" stroke="#15803d" strokeWidth="1.2" />
          <circle cx="18" cy="10.5" r="3.6" fill="#22c55e" stroke="#15803d" strokeWidth="1.2" />
          <circle cx="25" cy="14" r="4.2" fill="#4ade80" stroke="#15803d" strokeWidth="1.2" />
          <circle cx="18" cy="18.5" r="3.2" fill="#86efac" stroke="#15803d" strokeWidth="1.1" />
        </svg>
      );

    case 'hill':
      return (
        <svg width={size} height={size} viewBox="0 0 36 28" fill="none">
          <path
            d="M2 23L11.5 9L19 18L24.5 11.5L34 23H2Z"
            fill="#f5cfa6"
            fillOpacity="0.85"
            stroke="#b45309"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M8.5 13.5L11.5 9L14.5 13" stroke="#92400e" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M22.2 14.5L24.5 11.5L27.5 15" stroke="#92400e" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );

    case 'watercourse':
      return (
        <svg width={size} height={size} viewBox="0 0 36 24" fill="none">
          <path
            d="M2 16C7 8 13 20 18 12C23 4 29 16 34 8"
            stroke="#0284c7"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M2 16C7 8 13 20 18 12C23 4 29 16 34 8"
            stroke="#bae6fd"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeDasharray="3 3"
            fill="none"
          />
        </svg>
      );

    case 'canal':
      return (
        <svg width={size} height={size} viewBox="0 0 36 24" fill="none">
          <path
            d="M2 15C8 9 14 19 20 13C26 7 30 14 34 10"
            stroke="#1d4ed8"
            strokeWidth="7.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M2 15C8 9 14 19 20 13C26 7 30 14 34 10"
            stroke="#93c5fd"
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M5 13.5C9 10.5 14 16 19 12.5M23 10.5C27 8.5 30 11.5 32 10.2"
            stroke="#eff6ff"
            strokeWidth="1"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'compass':
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <circle cx="20" cy="20" r="8" fill="#e5e7eb" stroke="#9d174d" strokeWidth="1.2" />
          <path d="M20 7L23 17L33 20L23 23L20 33L17 23L7 20L17 17L20 7Z" fill="#d1d5db" stroke="#111827" strokeWidth="1.3" />
          <text x="20" y="5.5" textAnchor="middle" fill="#111827" fontSize="6" fontWeight="700">N</text>
          <text x="20" y="39" textAnchor="middle" fill="#111827" fontSize="6" fontWeight="700">S</text>
          <text x="37" y="22" textAnchor="middle" fill="#111827" fontSize="6" fontWeight="700">E</text>
          <text x="3" y="22" textAnchor="middle" fill="#111827" fontSize="6" fontWeight="700">W</text>
        </svg>
      );
  }
};

export const LinePreviewSvg: React.FC<{ kind: LineKind; width?: number }> = ({
  kind,
  width = 48,
}) => {
  const p = LINE_PRESETS[kind];
  const dashAttr = p.dash.length ? p.dash.join(' ') : undefined;
  return (
    <svg width={width} height={16} viewBox="0 0 48 16" fill="none">
      <line
        x1="2"
        y1="8"
        x2={p.arrowEnd ? '40' : '46'}
        y2="8"
        stroke={p.stroke}
        strokeWidth={Math.min(7, p.strokeWidth)}
        strokeLinecap="round"
        strokeDasharray={dashAttr}
      />
      {p.arrowEnd && <path d="M38 4L46 8L38 12Z" fill={p.stroke} />}
    </svg>
  );
};

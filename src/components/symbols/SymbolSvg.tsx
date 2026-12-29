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
          {/* Cream storefront wall */}
          <rect x="5" y="14" width="22" height="12" fill="#f5ddb3" stroke="#2d4154" strokeWidth="1.2" />
          {/* Left blue shop window with glass highlight */}
          <rect x="7.5" y="16.8" width="9" height="6.2" fill="#6fa3c2" stroke="#2d4154" strokeWidth="1.1" />
          <path d="M8.3 22.3L12.5 17.5H15L10.8 22.3H8.3Z" fill="#bce0f0" opacity="0.85" />
          {/* Right dark slate door */}
          <rect x="18.6" y="16.8" width="6" height="9.2" fill="#2f485e" stroke="#2d4154" strokeWidth="1" />
          {/* Striped scalloped awning (red-orange & cream) */}
          <path d="M5 8.5L3 13.8A2.6 2.6 0 0 0 8.2 13.8L9.6 8.5Z" fill="#cf4a38" stroke="#2d4154" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M9.6 8.5L8.2 13.8A2.6 2.6 0 0 0 13.4 13.8L13.8 8.5Z" fill="#fef1d6" stroke="#2d4154" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M13.8 8.5L13.4 13.8A2.6 2.6 0 0 0 18.6 13.8L18.2 8.5Z" fill="#cf4a38" stroke="#2d4154" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M18.2 8.5L18.6 13.8A2.6 2.6 0 0 0 23.8 13.8L22.4 8.5Z" fill="#fef1d6" stroke="#2d4154" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M22.4 8.5L23.8 13.8A2.6 2.6 0 0 0 29 13.8L27 8.5Z" fill="#cf4a38" stroke="#2d4154" strokeWidth="0.9" strokeLinejoin="round" />
          {/* Top fascia bar & base ledge */}
          <rect x="3.5" y="5" width="25" height="3.5" rx="0.6" fill="#2d4154" />
          <rect x="3.5" y="25.5" width="25" height="2" rx="0.6" fill="#2d4154" />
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
          <path d="M0.8 15L14.8 7L28.8 15" stroke="#111827" strokeWidth="2" strokeLinejoin="round" />
          <rect x="3.6" y="14" width="22.4" height="13" fill="#fff" stroke="#111827" strokeWidth="1.8" />
          <text x="14.8" y="24" textAnchor="middle" fill="#111827" fontSize="11" fontWeight="700" fontFamily="DM Sans, sans-serif">
            S
          </text>
          {/* green flag */}
          <line x1="26.6" y1="6" x2="26.6" y2="15" stroke="#111827" strokeWidth="1.5" />
          <path d="M26.6 6L31.6 8L26.6 10.5Z" fill="#16803c" />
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
          <text
            x="16"
            y="16.8"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#ffffff"
            fontSize="17.5"
            fontWeight="700"
            fontFamily="DM Sans, sans-serif"
          >
            S
          </text>
        </svg>
      );

    case 'end_house':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="13" fill="#fff" stroke="#dc1e1e" strokeWidth="2.6" />
          <text
            x="16"
            y="16.8"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#dc1e1e"
            fontSize="16.5"
            fontWeight="700"
            fontFamily="DM Sans, sans-serif"
          >
            E
          </text>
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
          <rect x="4.5" y="9.5" width="3.2" height="18.5" fill="#b8bcc2" stroke="#4b5563" strokeWidth="0.9" />
          <rect x="4" y="12" width="4.2" height="1.4" fill="#6b7280" />
          <rect x="4" y="16.5" width="4.2" height="1.4" fill="#6b7280" />
          <path d="M4.5 9.5L6.1 4.5L7.7 9.5Z" fill="#6b7280" stroke="#4b5563" strokeWidth="0.7" />
          <line x1="6.1" y1="2.5" x2="6.1" y2="4.8" stroke="#374151" strokeWidth="1" />
          <path d="M12.2 17C12.2 12 14.5 9.2 17.5 8.5C20.5 9.2 22.8 12 22.8 17Z" fill="#b8bcc2" stroke="#4b5563" strokeWidth="1" />
          <line x1="17.5" y1="5.8" x2="17.5" y2="8.8" stroke="#374151" strokeWidth="1" />
          <rect x="17.5" y="6" width="2.4" height="1.6" fill="#4b5563" />
          <rect x="4" y="17" width="25" height="11" fill="#d1d5db" stroke="#4b5563" strokeWidth="1.1" />
          <rect x="5.5" y="18.6" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" strokeWidth="0.5" />
          <rect x="8.2" y="18.6" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" strokeWidth="0.5" />
          <rect x="5.5" y="21.5" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" strokeWidth="0.5" />
          <rect x="8.2" y="21.5" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" strokeWidth="0.5" />
          <rect x="5.5" y="24.4" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" strokeWidth="0.5" />
          <rect x="8.2" y="24.4" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" strokeWidth="0.5" />
          <rect x="23.8" y="18.6" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" strokeWidth="0.5" />
          <rect x="26.2" y="18.6" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" strokeWidth="0.5" />
          <rect x="23.8" y="21.5" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" strokeWidth="0.5" />
          <rect x="26.2" y="21.5" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" strokeWidth="0.5" />
          <rect x="23.8" y="24.4" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" strokeWidth="0.5" />
          <rect x="26.2" y="24.4" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" strokeWidth="0.5" />
          <rect x="11.5" y="17" width="11" height="11" fill="#b8bcc2" stroke="#4b5563" strokeWidth="0.9" />
          <path d="M13.5 28V22.8A3.5 3.5 0 0 1 20.5 22.8V28Z" fill="#8f959e" stroke="#4b5563" strokeWidth="0.8" />
        </svg>
      );

    case 'health_facility':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <path
            d="M16 1.5L18.8 5.2H17.3V9L21.8 6.8L22.5 5.2L26.8 6.5L24.4 10.2L23.6 9.1L20.6 12L24.6 13.8L26 12.8L27.6 17L23.1 17.6L23.4 16.3L19.8 15.6L20.8 19.4L22.1 19.9L19.4 23.4L16.8 19.8L16 20L15.2 19.8L12.6 23.4L9.9 19.9L11.2 19.4L12.2 15.6L8.6 16.3L8.9 17.6L4.4 17L6 12.8L7.4 13.8L11.4 12L8.4 9.1L7.6 10.2L5.2 6.5L9.5 5.2L10.2 6.8L14.7 9V5.2H13.2L16 1.5Z"
            fill="#ffffff"
            stroke="#cbd5e1"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="13.5" r="6.4" fill="#e5e7eb" stroke="#9ca3af" strokeWidth="0.7" />
          <path d="M17.6 9.4A4.4 4.4 0 1 0 17.6 17.6A3.4 3.4 0 1 1 17.6 9.4Z" fill="#dc2626" />
          <path d="M17.6 11.6L18.1 12.9H19.5L18.4 13.7L18.8 15L17.6 14.2L16.4 15L16.8 13.7L15.7 12.9H17.1Z" fill="#dc2626" />
          <text
            x="16"
            y="29.8"
            textAnchor="middle"
            fill="#1d4ed8"
            fontSize="7.8"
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
          <path d="M13.2 6.2C13.5 3.8 16.5 3.5 19.5 3C22 2.6 24.5 2 26.5 2.4C24 3.8 21 4.8 18 5.4C16 5.8 14.8 6.4 14 7Z" fill="#6b7280" fillOpacity="0.65" />
          <path d="M11.6 22.8L12.4 7H14.4L15.2 22.8Z" fill="#9ca3af" stroke="#4b5563" strokeWidth="1" strokeLinejoin="round" />
          <rect x="12" y="6.6" width="2.8" height="1.2" fill="#6b7280" stroke="#4b5563" strokeWidth="0.6" />
          <rect x="10.2" y="22.8" width="6.4" height="6" fill="#e5e7eb" stroke="#4b5563" strokeWidth="1.1" />
          <line x1="11.8" y1="23.2" x2="11.8" y2="28.4" stroke="#4b5563" strokeWidth="0.9" />
          <line x1="13.4" y1="23.2" x2="13.4" y2="28.4" stroke="#4b5563" strokeWidth="0.9" />
          <line x1="15" y1="23.2" x2="15" y2="28.4" stroke="#4b5563" strokeWidth="0.9" />
        </svg>
      );

    case 'garden':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <rect
            x="1.5"
            y="3"
            width="29"
            height="26"
            rx="4.5"
            fill="#dcfce7"
            stroke="#15803d"
            strokeWidth="1.3"
            strokeDasharray="2.6 1.8"
          />
          <rect x="2.2" y="14.5" width="27.6" height="3" fill="#fef3c7" stroke="#d6c297" strokeWidth="0.4" />
          <rect x="14.5" y="3.7" width="3" height="24.6" fill="#fef3c7" stroke="#d6c297" strokeWidth="0.4" />
          <circle cx="16" cy="16" r="4.5" fill="#fef3c7" stroke="#b8a57d" strokeWidth="0.6" />
          <circle cx="16" cy="16" r="3.2" fill="#7dd3fc" stroke="#0284c7" strokeWidth="0.8" />
          <circle cx="16" cy="16" r="1.2" fill="#ffffff" />
          <circle cx="7.8" cy="9.2" r="3.3" fill="#22c55e" stroke="#15803d" strokeWidth="0.9" />
          <circle cx="7.1" cy="8.5" r="1.3" fill="#86efac" />
          <circle cx="24.2" cy="9.2" r="3.0" fill="#4ade80" stroke="#15803d" strokeWidth="0.9" />
          <circle cx="23.4" cy="8.5" r="0.85" fill="#f43f5e" />
          <circle cx="25.1" cy="9.7" r="0.85" fill="#f43f5e" />
          <circle cx="7.8" cy="22.8" r="3.0" fill="#4ade80" stroke="#15803d" strokeWidth="0.9" />
          <circle cx="7.0" cy="22.2" r="0.85" fill="#f59e0b" />
          <circle cx="8.6" cy="23.4" r="0.85" fill="#f59e0b" />
          <circle cx="24.2" cy="22.8" r="3.3" fill="#22c55e" stroke="#15803d" strokeWidth="0.9" />
          <circle cx="23.5" cy="22.1" r="1.3" fill="#86efac" />
        </svg>
      );

    case 'hill':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <path d="M1.5 23.5L7.5 18L12 19.5L18.5 13.5L24 16.5L30.5 21.5L21.5 25L11 26Z" fill="#eab36f" stroke="#7c4a1d" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M3 23L7.5 18L9 23.2Z" fill="#f7d5a8" />
          <path d="M11.5 24L18.5 13.5L17.5 22Z" fill="#d99a5e" />
          <path d="M7.5 18L12 19.5L10.5 24.5L9 23.2Z" fill="#a86228" />
          <path d="M18.5 13.5L24 16.5L22 23.5L17.5 22Z" fill="#9a4e1c" />
          <path d="M24 16.5L30.5 21.5L21.5 25L22 23.5Z" fill="#b86b32" />
          <polyline points="1.5,23.5 11,26 21.5,25 30.5,21.5" stroke="#6b3a12" strokeWidth="1.1" strokeLinejoin="round" fill="none" />
        </svg>
      );

    case 'watercourse':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <rect x="1" y="10.5" width="30" height="11" rx="2" fill="#8c6239" />
          <rect x="1" y="12.6" width="30" height="6.8" fill="#67e8f9" />
          <line x1="2" y1="14.4" x2="30" y2="14.4" stroke="#0e7490" strokeWidth="0.8" strokeDasharray="3 4" strokeOpacity="0.6" />
          <line x1="2" y1="17.8" x2="30" y2="17.8" stroke="#0e7490" strokeWidth="0.8" strokeDasharray="3 4" strokeOpacity="0.6" />
          <line x1="2.5" y1="16" x2="29.5" y2="16" stroke="#ecfeff" strokeWidth="1.2" strokeDasharray="5 6" strokeLinecap="round" />
        </svg>
      );

    case 'pond':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <path d="M2 16.5C2 11.5 8 9.2 15.5 9.2C21.5 9.2 26.5 11.2 29.8 14.2C31.2 15.8 30.2 18.8 26.8 20.5C22 22.8 12.5 23.8 6.5 21.2C3.2 19.8 2 18.5 2 16.5Z" fill="#16a34a" stroke="#15803d" strokeWidth="1.1" />
          <path d="M5.8 16.2C6 13 10.5 11.5 16 11.6C21 11.7 25 13.2 26.5 15.5C27.2 16.8 25.5 18.8 22.8 19.6C18.5 20.9 11.8 21.2 8.2 19.4C6.4 18.5 5.6 17.5 5.8 16.2Z" fill="#38bdf8" stroke="#0f766e" strokeWidth="0.8" />
          <path d="M8.5 15.5C10.5 13.8 16.5 13.6 21 14.8C23 15.3 23.5 16.8 21.5 17.5C17.5 18.8 11.5 18.5 9 17.1C8.2 16.7 8 15.9 8.5 15.5Z" fill="#bae6fd" fillOpacity="0.75" />
        </svg>
      );

    case 'market':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <rect x="2" y="9.5" width="28" height="15.5" fill="#e5d9c5" stroke="#6b5b47" strokeWidth="1.1" />
          <rect x="1.5" y="8" width="29" height="2.5" fill="#c4b293" stroke="#6b5b47" strokeWidth="0.9" />
          <rect x="2.5" y="10.5" width="27" height="4.2" fill="#6b5d47" />
          <line x1="4.5" y1="12.6" x2="10.5" y2="12.6" stroke="#d6c3a5" strokeWidth="0.9" />
          <line x1="13" y1="12.6" x2="19" y2="12.6" stroke="#d6c3a5" strokeWidth="0.9" />
          <line x1="21.5" y1="12.6" x2="27.5" y2="12.6" stroke="#d6c3a5" strokeWidth="0.9" />
          <rect x="3.8" y="16.5" width="7" height="8.5" fill="#f5f0e6" stroke="#6b5b47" strokeWidth="0.9" />
          <rect x="12.5" y="16.5" width="7" height="8.5" fill="#f5f0e6" stroke="#6b5b47" strokeWidth="0.9" />
          <rect x="21.2" y="16.5" width="7" height="8.5" fill="#f5f0e6" stroke="#6b5b47" strokeWidth="0.9" />
          <line x1="4.6" y1="19" x2="10" y2="19" stroke="#a89882" strokeWidth="0.7" strokeDasharray="1.4 1" />
          <line x1="4.6" y1="21.8" x2="10" y2="21.8" stroke="#a89882" strokeWidth="0.7" strokeDasharray="1.4 1" />
          <line x1="13.3" y1="19" x2="18.7" y2="19" stroke="#a89882" strokeWidth="0.7" strokeDasharray="1.4 1" />
          <line x1="13.3" y1="21.8" x2="18.7" y2="21.8" stroke="#a89882" strokeWidth="0.7" strokeDasharray="1.4 1" />
          <line x1="22" y1="19" x2="27.4" y2="19" stroke="#a89882" strokeWidth="0.7" strokeDasharray="1.4 1" />
          <line x1="22" y1="21.8" x2="27.4" y2="21.8" stroke="#a89882" strokeWidth="0.7" strokeDasharray="1.4 1" />
        </svg>
      );

    case 'petrol_pump':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <rect x="6.5" y="4.5" width="13.5" height="22.5" rx="1.2" fill="#93c5fd" stroke="#1e3a8a" strokeWidth="1.1" />
          <rect x="8.5" y="6.5" width="9.5" height="5.2" fill="#f8fafc" stroke="#1e3a8a" strokeWidth="0.9" />
          <line x1="7.5" y1="13.8" x2="19" y2="13.8" stroke="#2563eb" strokeWidth="0.8" />
          <rect x="5.5" y="26.2" width="15.5" height="2.2" fill="#60a5fa" stroke="#1e3a8a" strokeWidth="0.9" />
          <path d="M20 10.5C23.2 10.5 23.5 14 24.4 20.5L25.2 26" stroke="#334155" strokeWidth="1.4" strokeLinecap="round" fill="none" />
          <path d="M23.8 25.2H26.2L26.8 28H24.6Z" fill="#64748b" stroke="#1e293b" strokeWidth="0.8" strokeLinejoin="round" />
        </svg>
      );

    case 'tree_2':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <path d="M14.5 29L15 19H17L17.8 29Z" fill="#5c4033" />
          <path d="M16 3.5C19.5 3.5 21.8 5.2 22.4 7.8C25.2 8.2 26.8 10.8 26.2 13.8C27.2 16 26.2 19 23.6 20C21.8 21.4 19 21 17.5 19.8C16 20.8 13.5 20.8 12 19.6C9.2 20.6 6.8 19 6.2 16.5C5.2 14.2 6 11.4 8 10C7.8 7 10 4.8 12.8 4.8C13.6 3.9 14.8 3.5 16 3.5Z" fill="#16a34a" stroke="#15803d" strokeWidth="0.9" strokeLinejoin="round" />
          <circle cx="13.5" cy="10.5" r="3.6" fill="#22c55e" fillOpacity="0.85" />
          <circle cx="19" cy="11.5" r="3.2" fill="#22c55e" fillOpacity="0.65" />
        </svg>
      );

    case 'flower':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <line x1="16" y1="12.5" x2="16" y2="28.5" stroke="#166534" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M16 24.5C18.5 20.5 22.5 19 23.5 19.8C23.8 21.8 20.2 25.8 16 25.8Z" fill="#22c55e" stroke="#166534" strokeWidth="0.9" />
          <circle cx="16" cy="6.2" r="3.4" fill="#ef4444" stroke="#b91c1c" strokeWidth="0.6" />
          <circle cx="20.2" cy="9.3" r="3.4" fill="#ef4444" stroke="#b91c1c" strokeWidth="0.6" />
          <circle cx="18.6" cy="14.2" r="3.4" fill="#ef4444" stroke="#b91c1c" strokeWidth="0.6" />
          <circle cx="13.4" cy="14.2" r="3.4" fill="#ef4444" stroke="#b91c1c" strokeWidth="0.6" />
          <circle cx="11.8" cy="9.3" r="3.4" fill="#ef4444" stroke="#b91c1c" strokeWidth="0.6" />
          <circle cx="16" cy="10.8" r="2" fill="#fde047" stroke="#ca8a04" strokeWidth="0.5" />
        </svg>
      );

    case 'railway':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <path d="M1.5 13C10 10.5 22 10.5 30.5 13" stroke="#111827" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <path d="M1.5 21C10 18.5 22 18.5 30.5 21" stroke="#111827" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <line x1="4.2" y1="8.8" x2="5.4" y2="24.5" stroke="#111827" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="9.8" y1="7.6" x2="10.5" y2="23.2" stroke="#111827" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="15.5" y1="7.2" x2="15.8" y2="22.8" stroke="#111827" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="21.2" y1="7.5" x2="21.1" y2="23.2" stroke="#111827" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="26.8" y1="8.5" x2="26.1" y2="24.5" stroke="#111827" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case 'tower':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <line x1="11" y1="29" x2="14.4" y2="3.5" stroke="#475569" strokeWidth="1.1" />
          <line x1="21" y1="29" x2="17.6" y2="3.5" stroke="#475569" strokeWidth="1.1" />
          <line x1="14.4" y1="3.5" x2="17.6" y2="3.5" stroke="#475569" strokeWidth="0.9" />
          <line x1="13.8" y1="7.8" x2="18.2" y2="7.8" stroke="#475569" strokeWidth="0.8" />
          <line x1="13.3" y1="12.1" x2="18.7" y2="12.1" stroke="#475569" strokeWidth="0.8" />
          <line x1="12.7" y1="16.4" x2="19.3" y2="16.4" stroke="#475569" strokeWidth="0.8" />
          <line x1="12.1" y1="20.8" x2="19.9" y2="20.8" stroke="#475569" strokeWidth="0.8" />
          <line x1="11.6" y1="25" x2="20.4" y2="25" stroke="#475569" strokeWidth="0.8" />
          <line x1="11" y1="29" x2="21" y2="29" stroke="#475569" strokeWidth="1" />
          <line x1="14.4" y1="3.5" x2="18.2" y2="7.8" stroke="#64748b" strokeWidth="0.65" />
          <line x1="17.6" y1="3.5" x2="13.8" y2="7.8" stroke="#64748b" strokeWidth="0.65" />
          <line x1="13.8" y1="7.8" x2="18.7" y2="12.1" stroke="#64748b" strokeWidth="0.65" />
          <line x1="18.2" y1="7.8" x2="13.3" y2="12.1" stroke="#64748b" strokeWidth="0.65" />
          <line x1="13.3" y1="12.1" x2="19.3" y2="16.4" stroke="#64748b" strokeWidth="0.65" />
          <line x1="18.7" y1="12.1" x2="12.7" y2="16.4" stroke="#64748b" strokeWidth="0.65" />
          <line x1="12.7" y1="16.4" x2="19.9" y2="20.8" stroke="#64748b" strokeWidth="0.65" />
          <line x1="19.3" y1="16.4" x2="12.1" y2="20.8" stroke="#64748b" strokeWidth="0.65" />
          <line x1="12.1" y1="20.8" x2="20.4" y2="25" stroke="#64748b" strokeWidth="0.65" />
          <line x1="19.9" y1="20.8" x2="11.6" y2="25" stroke="#64748b" strokeWidth="0.65" />
          <line x1="11.6" y1="25" x2="21" y2="29" stroke="#64748b" strokeWidth="0.65" />
          <line x1="20.4" y1="25" x2="11" y2="29" stroke="#64748b" strokeWidth="0.65" />
        </svg>
      );

    case 'hotel':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <rect x="3" y="3" width="26" height="26" rx="4" fill="#1e40af" />
          <path d="M9.2 11H20.4V17.5C20.4 20.2 18.2 21.8 14.8 21.8C11.4 21.8 9.2 20.2 9.2 17.5Z" fill="#ffffff" />
          <path d="M20.2 12.6H22.8C24 12.6 24.4 13.4 24.4 14.8C24.4 16.2 24 17.1 22.8 17.1H20.2" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <rect x="6.8" y="22.8" width="18.4" height="2.2" rx="1.1" fill="#ffffff" />
        </svg>
      );

    case 'transit_point':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="13.5" fill="#ffffff" stroke="#14b8a6" strokeWidth="2.4" />
          <text
            x="16"
            y="16.5"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#1d4ed8"
            fontSize="15.5"
            fontWeight="700"
            fontFamily="DM Sans, sans-serif"
          >
            T
          </text>
        </svg>
      );

    case 'aic_point':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <rect
            x="1.5"
            y="5"
            width="29"
            height="22"
            rx="11"
            fill="#ea580c"
            stroke="#9a3412"
            strokeWidth="1.8"
          />
          <text
            x="16"
            y="16.5"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#ffffff"
            fontSize="10.5"
            fontWeight="700"
            fontFamily="DM Sans, sans-serif"
          >
            AIC
          </text>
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
  if (kind === 'road') {
    return (
      <svg width={width} height={16} viewBox="0 0 48 16" fill="none">
        <rect x="1" y="2.5" width="46" height="11" fill="#4f6372" />
        <line x1="1" y1="4" x2="47" y2="4" stroke="#f8fafc" strokeWidth="0.9" />
        <line x1="1" y1="12" x2="47" y2="12" stroke="#f8fafc" strokeWidth="0.9" />
        <line x1="2" y1="8" x2="46" y2="8" stroke="#f8fafc" strokeWidth="1.2" strokeDasharray="6 5" />
      </svg>
    );
  }
  if (kind === 'street') {
    return (
      <svg width={width} height={16} viewBox="0 0 48 16" fill="none">
        <line x1="2" y1="8" x2="46" y2="8" stroke="#ea580c" strokeWidth="8" strokeLinecap="round" />
        <line x1="2" y1="8" x2="46" y2="8" stroke="#fde047" strokeWidth="5.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'watercourse') {
    return (
      <svg width={width} height={16} viewBox="0 0 48 16" fill="none">
        <rect x="1" y="3" width="46" height="10" rx="2" fill="#8c6239" />
        <rect x="1" y="5" width="46" height="6" fill="#67e8f9" />
        <line x1="2" y1="8" x2="46" y2="8" stroke="#ecfeff" strokeWidth="1.1" strokeDasharray="5 5" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'canal') {
    return (
      <svg width={width} height={16} viewBox="0 0 48 16" fill="none">
        <rect x="1" y="3" width="46" height="10" rx="4" fill="#1d4ed8" />
        <rect x="2" y="5" width="44" height="6" rx="3" fill="#93c5fd" />
        <line x1="4" y1="8" x2="44" y2="8" stroke="#eff6ff" strokeWidth="1.1" strokeDasharray="7 6" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'railway') {
    return (
      <svg width={width} height={16} viewBox="0 0 48 16" fill="none">
        <line x1="5" y1="2.5" x2="5" y2="13.5" stroke="#111827" strokeWidth="1.3" strokeLinecap="round" />
        <line x1="12" y1="2.5" x2="12" y2="13.5" stroke="#111827" strokeWidth="1.3" strokeLinecap="round" />
        <line x1="19" y1="2.5" x2="19" y2="13.5" stroke="#111827" strokeWidth="1.3" strokeLinecap="round" />
        <line x1="26" y1="2.5" x2="26" y2="13.5" stroke="#111827" strokeWidth="1.3" strokeLinecap="round" />
        <line x1="33" y1="2.5" x2="33" y2="13.5" stroke="#111827" strokeWidth="1.3" strokeLinecap="round" />
        <line x1="40" y1="2.5" x2="40" y2="13.5" stroke="#111827" strokeWidth="1.3" strokeLinecap="round" />
        <line x1="1" y1="5" x2="47" y2="5" stroke="#111827" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="1" y1="11" x2="47" y2="11" stroke="#111827" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'double_arrow') {
    const sw = Math.max(1.8, Math.min(3.5, p.strokeWidth * 0.9));
    return (
      <svg width={width} height={16} viewBox="0 0 48 16" fill="none">
        <line
          x1="8"
          y1="4.8"
          x2="40"
          y2="4.8"
          stroke={p.stroke}
          strokeWidth={sw}
          strokeLinecap="round"
        />
        <path d="M38.5 2.4L44.5 4.8L38.5 7.2Z" fill={p.stroke} />
        <line
          x1="8"
          y1="11.2"
          x2="40"
          y2="11.2"
          stroke={p.stroke}
          strokeWidth={sw}
          strokeLinecap="round"
        />
        <path d="M9.5 8.8L3.5 11.2L9.5 13.6Z" fill={p.stroke} />
      </svg>
    );
  }
  const dashAttr = p.dash.length ? p.dash.join(' ') : undefined;
  const previewStrokeW = kind === 'uc_boundary' ? 4 : Math.min(7, p.strokeWidth);
  return (
    <svg width={width} height={16} viewBox="0 0 48 16" fill="none">
      {p.arrowStart && (
        <polyline
          points="3,4.2 9,8 3,11.8"
          stroke={p.stroke}
          strokeWidth={Math.max(2, previewStrokeW * 0.9)}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <line
        x1={p.arrowStart ? '9' : kind === 'uc_boundary' ? '1' : '2'}
        y1="8"
        x2={p.arrowEnd ? '40.5' : kind === 'uc_boundary' ? '47' : '46'}
        y2="8"
        stroke={p.stroke}
        strokeWidth={previewStrokeW}
        strokeLinecap="round"
        strokeDasharray={dashAttr}
      />
      {p.arrowEnd && <path d="M39 4.8L45.5 8L39 11.2Z" fill={p.stroke} />}
    </svg>
  );
};

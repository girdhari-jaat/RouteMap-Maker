import { saveFileUniversal, SaveFileResult, sanitizeFilename } from './nativeSave';
import {
  DEFAULT_LAYER_ORDER,
  LAYER_GROUP_META,
  getLayerGroupState,
  getObjectLayerGroup,
  getPageLayerOrder,
} from '../constants/layers';
import {
  DEFAULT_TEMPLATE_FIELDS,
  DRAW_AREA,
  LINE_PRESETS,
  PAGE_HEIGHT,
  PAGE_MARGIN,
  PAGE_WIDTH,
  TEMPLATE_COLORS,
  getCompassOrientation,
  getDashArray,
  getPageLayout,
  getPageLegendItems,
  getPageOrientation,
} from '../constants/template';
import {
  HouseObject,
  LayerGroupId,
  LineObject,
  MapObject,
  MapPage,
  ShapeObject,
  SymbolKind,
  SymbolObject,
  TextObject,
} from '../types/map';
import { countHouses, countSchoolsAndMadarsas } from '../store/useEditorStore';
import { generateId } from './id';
import { computeSettlementCounts, shouldFlipSymbolLabelAbove } from './mapTools';
import { measureTextBackgroundBox } from './text';
import {
  computeDoubleArrowTracks,
  computeOffsetPolylines,
  computeRailwayTies,
  computeStartChevronPoints,
  isLinearSymbolLineKind,
} from './linearSymbols';

const METADATA_ID = 'routemap-maker-data';

function escXml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toHexByte(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0');
}

function normalizeSvgPaint(rawColor: string | undefined): { color: string; opacity?: number } {
  const trimmed = (rawColor || '').trim();
  if (!trimmed || trimmed === 'none' || trimmed === 'transparent') {
    return { color: 'none' };
  }
  const rgbaMatch = trimmed.match(
    /^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)(?:\s*,\s*([0-9.]+))?\s*\)$/i
  );
  if (rgbaMatch) {
    const r = Number(rgbaMatch[1]);
    const g = Number(rgbaMatch[2]);
    const b = Number(rgbaMatch[3]);
    const a = rgbaMatch[4] !== undefined ? Number(rgbaMatch[4]) : 1;
    if (a <= 0.001) return { color: 'none' };
    return {
      color: `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`,
      opacity: a < 0.999 ? Math.round(a * 1000) / 1000 : undefined,
    };
  }
  return { color: trimmed };
}

function svgPaintAttrs(attrName: 'fill' | 'stroke', rawColor: string | undefined): string {
  const { color, opacity } = normalizeSvgPaint(rawColor);
  if (color === 'none') return ` ${attrName}="none"`;
  return ` ${attrName}="${escXml(color)}"${opacity !== undefined ? ` ${attrName}-opacity="${opacity}"` : ''}`;
}

function renderArrowPolygonFromSegment(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  length: number,
  width: number,
  color: string
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.5) return '';
  const ux = dx / dist;
  const uy = dy / dist;
  const px = -uy;
  const py = ux;
  const halfW = width / 2;
  const bx = x2 - ux * length;
  const by = y2 - uy * length;
  const p1 = `${x2.toFixed(2)},${y2.toFixed(2)}`;
  const p2 = `${(bx + px * halfW).toFixed(2)},${(by + py * halfW).toFixed(2)}`;
  const p3 = `${(bx - px * halfW).toFixed(2)},${(by - py * halfW).toFixed(2)}`;
  return `<polygon points="${p1} ${p2} ${p3}"${svgPaintAttrs('fill', color)}/>`;
}

function trimLineEndForArrow(points: number[], trimLen: number): number[] {
  if (points.length < 4) return points;
  const out = [...points];
  const n = out.length;
  const x1 = out[n - 4];
  const y1 = out[n - 3];
  const x2 = out[n - 2];
  const y2 = out[n - 1];
  const dist = Math.hypot(x2 - x1, y2 - y1);
  if (dist <= trimLen + 1) return out;
  const ratio = (dist - trimLen) / dist;
  out[n - 2] = x1 + (x2 - x1) * ratio;
  out[n - 1] = y1 + (y2 - y1) * ratio;
  return out;
}

function renderSymbolSvgBody(
  kind: SymbolKind,
  strokeColor?: string,
  fillColor?: string,
  symbolLabel?: string
): string {
  switch (kind) {
    case 'house_hold': {
      const s = strokeColor || '#b87344';
      const f = fillColor || '#fff8f1';
      return `
        <rect x="6" y="14" width="20" height="13.5" fill="${f}" stroke="${s}" stroke-width="1.8"/>
        <polyline points="3,15 16,4.5 29,15" fill="none" stroke="${s}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    case 'settlement':
      return `
        <rect x="2.5" y="13" width="10.5" height="8.5" fill="#fdecd8" stroke="#b87344" stroke-width="1.2"/>
        <polyline points="0.5,14 7.7,7.5 15,14" fill="none" stroke="#b87344" stroke-width="1.5" stroke-linejoin="round"/>
        <rect x="19" y="13" width="10.5" height="8.5" fill="#fdecd8" stroke="#b87344" stroke-width="1.2"/>
        <polyline points="17,14 24.2,7.5 31.5,14" fill="none" stroke="#b87344" stroke-width="1.5" stroke-linejoin="round"/>
        <rect x="9" y="17" width="14" height="9.5" fill="#fff8f1" stroke="#b87344" stroke-width="1.4"/>
        <polyline points="6.5,18 16,10 25.5,18" fill="none" stroke="#b87344" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="14" y="21" width="4" height="5.5" fill="#fff8f1" stroke="#b87344" stroke-width="1.1"/>`;
    case 'cvs':
      return `
        <circle cx="16" cy="16" r="14" fill="#7f4ca5"/>
        <circle cx="16" cy="10.5" r="2.6" fill="#ffffff"/>
        <path d="M 12.4 22.5 L 12.4 17 A 3.6 3.6 0 0 1 19.6 17 L 19.6 22.5" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="9.2" cy="12.5" r="2" fill="#ffffff"/>
        <path d="M 6.8 22.5 L 6.8 18 A 2.5 2.5 0 0 1 11.2 16" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="22.8" cy="12.5" r="2" fill="#ffffff"/>
        <path d="M 25.2 22.5 L 25.2 18 A 2.5 2.5 0 0 0 20.8 16" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/>`;
    case 'shop':
      return `
        <rect x="5" y="14" width="22" height="12" fill="#f5ddb3" stroke="#2d4154" stroke-width="1.2"/>
        <rect x="7.5" y="16.8" width="9" height="6.2" fill="#6fa3c2" stroke="#2d4154" stroke-width="1.1"/>
        <path d="M 8.3 22.3 L 12.5 17.5 L 15 17.5 L 10.8 22.3 Z" fill="#bce0f0" opacity="0.85"/>
        <rect x="18.6" y="16.8" width="6" height="9.2" fill="#2f485e" stroke="#2d4154" stroke-width="1"/>
        <path d="M 5 8.5 L 3 13.8 A 2.6 2.6 0 0 0 8.2 13.8 L 9.6 8.5 Z" fill="#cf4a38" stroke="#2d4154" stroke-width="0.9" stroke-linejoin="round"/>
        <path d="M 9.6 8.5 L 8.2 13.8 A 2.6 2.6 0 0 0 13.4 13.8 L 13.8 8.5 Z" fill="#fef1d6" stroke="#2d4154" stroke-width="0.9" stroke-linejoin="round"/>
        <path d="M 13.8 8.5 L 13.4 13.8 A 2.6 2.6 0 0 0 18.6 13.8 L 18.2 8.5 Z" fill="#cf4a38" stroke="#2d4154" stroke-width="0.9" stroke-linejoin="round"/>
        <path d="M 18.2 8.5 L 18.6 13.8 A 2.6 2.6 0 0 0 23.8 13.8 L 22.4 8.5 Z" fill="#fef1d6" stroke="#2d4154" stroke-width="0.9" stroke-linejoin="round"/>
        <path d="M 22.4 8.5 L 23.8 13.8 A 2.6 2.6 0 0 0 29 13.8 L 27 8.5 Z" fill="#cf4a38" stroke="#2d4154" stroke-width="0.9" stroke-linejoin="round"/>
        <rect x="3.5" y="5" width="25" height="3.5" rx="0.6" fill="#2d4154"/>
        <rect x="3.5" y="25.5" width="25" height="2" rx="0.6" fill="#2d4154"/>`;
    case 'mosque':
      return `
        <rect x="6" y="18" width="20" height="10" fill="#111827"/>
        <rect x="4.5" y="7" width="3.4" height="21" fill="#111827"/>
        <path d="M 4 7 L 6.2 3 L 8.4 7 Z" fill="#111827"/>
        <rect x="24.1" y="7" width="3.4" height="21" fill="#111827"/>
        <path d="M 23.6 7 L 25.8 3 L 28 7 Z" fill="#111827"/>
        <path d="M 10 18 C 10 13 12.5 10 16 8.5 C 19.5 10 22 13 22 18 Z" fill="#111827"/>
        <line x1="16" y1="5.5" x2="16" y2="9" stroke="#111827" stroke-width="1.6"/>
        <path d="M 13.8 28 L 13.8 23.8 A 2.2 2.2 0 0 1 18.2 23.8 L 18.2 28 Z" fill="#ffffff"/>`;
    case 'dargah':
      return `
        <rect x="5" y="6" width="2.8" height="22" fill="#111827"/>
        <rect x="24.2" y="6" width="2.8" height="22" fill="#111827"/>
        <rect x="5" y="11" width="22" height="3.2" fill="#111827"/>
        <path d="M 10 11 C 10 8 12.5 6 16 6 C 19.5 6 22 8 22 11 Z" fill="#111827"/>
        <rect x="11" y="21" width="10" height="7" fill="#111827"/>
        <rect x="12.5" y="18.5" width="7" height="3" fill="#111827"/>
        <path d="M 6.4 6 L 6.4 2.5 L 10.5 4.2 Z" fill="#16803c"/>
        <path d="M 25.6 6 L 25.6 2.5 L 29.5 4.2 Z" fill="#16803c"/>`;
    case 'temple':
      return `
        <path d="M 7 27 L 7 18 L 11 14 L 13.5 9 L 16 5.5 L 18.5 9 L 21 14 L 25 18 L 25 27 Z" fill="#fef2f2" stroke="#dc2626" stroke-width="2" stroke-linejoin="round"/>
        <line x1="16" y1="1.5" x2="16" y2="5.5" stroke="#dc2626" stroke-width="1.8"/>
        <path d="M 16 2 L 21.5 3.6 L 16 5 Z" fill="#dc2626"/>
        <path d="M 13 27 L 13 22 A 3 3 0 0 1 19 22 L 19 27 Z" fill="#dc2626"/>
        <line x1="9" y1="18" x2="23" y2="18" stroke="#dc2626" stroke-width="1.4"/>`;
    case 'school':
      return `<g transform="translate(16,0) scale(0.9,1) translate(-16,0)">
        <rect x="3.6" y="14" width="22.4" height="13" fill="#ffffff" stroke="#111827" stroke-width="1.8"/>
        <polyline points="0.8,15 14.8,6.8 28.8,15" fill="none" stroke="#111827" stroke-width="2" stroke-linejoin="round"/>
        <text x="14.8" y="24" text-anchor="middle" fill="#111827" font-size="11" font-weight="700" font-family="DM Sans, sans-serif">S</text>
        <line x1="26.6" y1="5.5" x2="26.6" y2="15" stroke="#111827" stroke-width="1.5"/>
        <path d="M 26.6 5.5 L 31.6 7.8 L 26.6 10.2 Z" fill="#16803c"/>
      </g>`;
    case 'madarsa':
      return `
        <rect x="4.5" y="9.5" width="3.2" height="18.5" fill="#b8bcc2" stroke="#4b5563" stroke-width="0.9"/>
        <rect x="4" y="12" width="4.2" height="1.4" fill="#6b7280"/>
        <rect x="4" y="16.5" width="4.2" height="1.4" fill="#6b7280"/>
        <path d="M 4.5 9.5 L 6.1 4.5 L 7.7 9.5 Z" fill="#6b7280" stroke="#4b5563" stroke-width="0.7"/>
        <line x1="6.1" y1="2.5" x2="6.1" y2="4.8" stroke="#374151" stroke-width="1"/>
        <path d="M 12.2 17 C 12.2 12 14.5 9.2 17.5 8.5 C 20.5 9.2 22.8 12 22.8 17 Z" fill="#b8bcc2" stroke="#4b5563" stroke-width="1"/>
        <line x1="17.5" y1="5.8" x2="17.5" y2="8.8" stroke="#374151" stroke-width="1"/>
        <rect x="17.5" y="6" width="2.4" height="1.6" fill="#4b5563"/>
        <rect x="4" y="17" width="25" height="11" fill="#d1d5db" stroke="#4b5563" stroke-width="1.1"/>
        <rect x="5.5" y="18.6" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" stroke-width="0.5"/>
        <rect x="8.2" y="18.6" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" stroke-width="0.5"/>
        <rect x="5.5" y="21.5" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" stroke-width="0.5"/>
        <rect x="8.2" y="21.5" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" stroke-width="0.5"/>
        <rect x="5.5" y="24.4" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" stroke-width="0.5"/>
        <rect x="8.2" y="24.4" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" stroke-width="0.5"/>
        <rect x="23.8" y="18.6" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" stroke-width="0.5"/>
        <rect x="26.2" y="18.6" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" stroke-width="0.5"/>
        <rect x="23.8" y="21.5" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" stroke-width="0.5"/>
        <rect x="26.2" y="21.5" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" stroke-width="0.5"/>
        <rect x="23.8" y="24.4" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" stroke-width="0.5"/>
        <rect x="26.2" y="24.4" width="1.8" height="1.8" fill="#f8fafc" stroke="#6b7280" stroke-width="0.5"/>
        <rect x="11.5" y="17" width="11" height="11" fill="#b8bcc2" stroke="#4b5563" stroke-width="0.9"/>
        <path d="M 13.5 28 L 13.5 22.8 A 3.5 3.5 0 0 1 20.5 22.8 L 20.5 28 Z" fill="#8f959e" stroke="#4b5563" stroke-width="0.8"/>`;
    case 'health_house':
      return `
        <path d="M 19.5 3.8 A 4.8 4.8 0 1 0 19.5 11.4 A 3.9 3.9 0 1 1 19.5 3.8 Z" fill="#111827"/>
        <circle cx="19.6" cy="7.6" r="1.3" fill="#dc2626"/>
        <rect x="7" y="16" width="18" height="11" fill="#ffffff" stroke="#111827" stroke-width="1.8"/>
        <polyline points="4,17 16,9 28,17" fill="none" stroke="#111827" stroke-width="2" stroke-linejoin="round"/>
        <path d="M 13 27 L 13 21 L 19 21 L 19 27" fill="none" stroke="#111827" stroke-width="1.6"/>`;
    case 'health_facility':
      return `
        <path d="M 16 1.5 L 18.8 5.2 L 17.3 5.2 L 17.3 9 L 21.8 6.8 L 22.5 5.2 L 26.8 6.5 L 24.4 10.2 L 23.6 9.1 L 20.6 12 L 24.6 13.8 L 26 12.8 L 27.6 17 L 23.1 17.6 L 23.4 16.3 L 19.8 15.6 L 20.8 19.4 L 22.1 19.9 L 19.4 23.4 L 16.8 19.8 L 16 20 L 15.2 19.8 L 12.6 23.4 L 9.9 19.9 L 11.2 19.4 L 12.2 15.6 L 8.6 16.3 L 8.9 17.6 L 4.4 17 L 6 12.8 L 7.4 13.8 L 11.4 12 L 8.4 9.1 L 7.6 10.2 L 5.2 6.5 L 9.5 5.2 L 10.2 6.8 L 14.7 9 L 14.7 5.2 L 13.2 5.2 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="0.9" stroke-linejoin="round"/>
        <circle cx="16" cy="13.5" r="6.4" fill="#e5e7eb" stroke="#9ca3af" stroke-width="0.7"/>
        <path d="M 17.6 9.4 A 4.4 4.4 0 1 0 17.6 17.6 A 3.4 3.4 0 1 1 17.6 9.4 Z" fill="#dc2626"/>
        <path d="M 17.6 11.6 L 18.1 12.9 L 19.5 12.9 L 18.4 13.7 L 18.8 15 L 17.6 14.2 L 16.4 15 L 16.8 13.7 L 15.7 12.9 L 17.1 12.9 Z" fill="#dc2626"/>
        <text x="16" y="29.8" text-anchor="middle" fill="#1d4ed8" font-size="7.8" font-weight="700" font-family="DM Sans, sans-serif">TSC</text>`;
    case 'mmp':
      return `
        <ellipse cx="16" cy="16" rx="15" ry="11" fill="#ffffff" stroke="#1d4ed8" stroke-width="1.6" stroke-dasharray="3 2"/>
        <path d="M 16 7 L 9.5 17.5 L 22.5 17.5 Z" fill="#ea7a1f" fill-opacity="0.85" stroke="#b87344" stroke-width="1"/>
        <text x="16" y="23" text-anchor="middle" fill="#1d3c78" font-size="7.2" font-weight="700" font-family="DM Sans, sans-serif">MMP</text>`;
    case 'brick_kiln':
      return `
        <path d="M 13.2 6.2 C 13.5 3.8 16.5 3.5 19.5 3 C 22 2.6 24.5 2 26.5 2.4 C 24 3.8 21 4.8 18 5.4 C 16 5.8 14.8 6.4 14 7 Z" fill="#6b7280" fill-opacity="0.65"/>
        <path d="M 11.6 22.8 L 12.4 7 L 14.4 7 L 15.2 22.8 Z" fill="#9ca3af" stroke="#4b5563" stroke-width="1" stroke-linejoin="round"/>
        <rect x="12" y="6.6" width="2.8" height="1.2" fill="#6b7280" stroke="#4b5563" stroke-width="0.6"/>
        <rect x="10.2" y="22.8" width="6.4" height="6" fill="#e5e7eb" stroke="#4b5563" stroke-width="1.1"/>
        <line x1="11.8" y1="23.2" x2="11.8" y2="28.4" stroke="#4b5563" stroke-width="0.9"/>
        <line x1="13.4" y1="23.2" x2="13.4" y2="28.4" stroke="#4b5563" stroke-width="0.9"/>
        <line x1="15" y1="23.2" x2="15" y2="28.4" stroke="#4b5563" stroke-width="0.9"/>`;
    case 'start_house':
      return `
        <circle cx="16" cy="16" r="13.5" fill="#1129c6"/>
        <text x="16" y="23.1" text-anchor="middle" fill="#ffffff" font-size="20.5" font-weight="700" font-family="DM Sans, sans-serif">S</text>`;
    case 'end_house':
      return `
        <circle cx="16" cy="16" r="13" fill="#ffffff" stroke="#dc1e1e" stroke-width="2.6"/>
        <text x="16" y="22.9" text-anchor="middle" fill="#dc1e1e" font-size="20" font-weight="700" font-family="DM Sans, sans-serif">E</text>`;
    case 'tree':
      return `
        <rect x="14.2" y="19" width="3.6" height="9.5" fill="#8b5a2b"/>
        <circle cx="16" cy="12.5" r="7.5" fill="#4ade80" fill-opacity="0.65" stroke="#16803c" stroke-width="1.6"/>
        <circle cx="11.2" cy="15.5" r="4.6" fill="#4ade80" fill-opacity="0.65" stroke="#16803c" stroke-width="1.4"/>
        <circle cx="20.8" cy="15.5" r="4.6" fill="#4ade80" fill-opacity="0.65" stroke="#16803c" stroke-width="1.4"/>`;
    case 'tree_2':
      return `
        <path d="M 14.5 29 L 15 19 L 17 19 L 17.8 29 Z" fill="#5c4033"/>
        <path d="M 16 3.5 C 19.5 3.5 21.8 5.2 22.4 7.8 C 25.2 8.2 26.8 10.8 26.2 13.8 C 27.2 16 26.2 19 23.6 20 C 21.8 21.4 19 21 17.5 19.8 C 16 20.8 13.5 20.8 12 19.6 C 9.2 20.6 6.8 19 6.2 16.5 C 5.2 14.2 6 11.4 8 10 C 7.8 7 10 4.8 12.8 4.8 C 13.6 3.9 14.8 3.5 16 3.5 Z" fill="#16a34a" stroke="#15803d" stroke-width="0.9" stroke-linejoin="round"/>
        <circle cx="13.5" cy="10.5" r="3.6" fill="#22c55e" fill-opacity="0.85"/>
        <circle cx="19" cy="11.5" r="3.2" fill="#22c55e" fill-opacity="0.65"/>`;
    case 'flower':
      return `
        <line x1="16" y1="12.5" x2="16" y2="28.5" stroke="#166534" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M 16 24.5 C 18.5 20.5 22.5 19 23.5 19.8 C 23.8 21.8 20.2 25.8 16 25.8 Z" fill="#22c55e" stroke="#166534" stroke-width="0.9"/>
        <circle cx="16" cy="6.2" r="3.4" fill="#ef4444" stroke="#b91c1c" stroke-width="0.6"/>
        <circle cx="20.2" cy="9.3" r="3.4" fill="#ef4444" stroke="#b91c1c" stroke-width="0.6"/>
        <circle cx="18.6" cy="14.2" r="3.4" fill="#ef4444" stroke="#b91c1c" stroke-width="0.6"/>
        <circle cx="13.4" cy="14.2" r="3.4" fill="#ef4444" stroke="#b91c1c" stroke-width="0.6"/>
        <circle cx="11.8" cy="9.3" r="3.4" fill="#ef4444" stroke="#b91c1c" stroke-width="0.6"/>
        <circle cx="16" cy="10.8" r="2" fill="#fde047" stroke="#ca8a04" stroke-width="0.5"/>`;
    case 'garden':
      return `
        <rect x="1.5" y="3" width="29" height="26" rx="4.5" fill="#dcfce7" stroke="#15803d" stroke-width="1.3" stroke-dasharray="2.6 1.8"/>
        <rect x="2.2" y="14.5" width="27.6" height="3" fill="#fef3c7" stroke="#d6c297" stroke-width="0.4"/>
        <rect x="14.5" y="3.7" width="3" height="24.6" fill="#fef3c7" stroke="#d6c297" stroke-width="0.4"/>
        <circle cx="16" cy="16" r="4.5" fill="#fef3c7" stroke="#b8a57d" stroke-width="0.6"/>
        <circle cx="16" cy="16" r="3.2" fill="#7dd3fc" stroke="#0284c7" stroke-width="0.8"/>
        <circle cx="16" cy="16" r="1.2" fill="#ffffff"/>
        <circle cx="7.8" cy="9.2" r="3.3" fill="#22c55e" stroke="#15803d" stroke-width="0.9"/>
        <circle cx="7.1" cy="8.5" r="1.3" fill="#86efac"/>
        <circle cx="24.2" cy="9.2" r="3.0" fill="#4ade80" stroke="#15803d" stroke-width="0.9"/>
        <circle cx="23.4" cy="8.5" r="0.85" fill="#f43f5e"/>
        <circle cx="25.1" cy="9.7" r="0.85" fill="#f43f5e"/>
        <circle cx="7.8" cy="22.8" r="3.0" fill="#4ade80" stroke="#15803d" stroke-width="0.9"/>
        <circle cx="7.0" cy="22.2" r="0.85" fill="#f59e0b"/>
        <circle cx="8.6" cy="23.4" r="0.85" fill="#f59e0b"/>
        <circle cx="24.2" cy="22.8" r="3.3" fill="#22c55e" stroke="#15803d" stroke-width="0.9"/>
        <circle cx="23.5" cy="22.1" r="1.3" fill="#86efac"/>`;
    case 'hill':
      return `
        <path d="M 1.5 23.5 L 7.5 18 L 12 19.5 L 18.5 13.5 L 24 16.5 L 30.5 21.5 L 21.5 25 L 11 26 Z" fill="#eab36f" stroke="#7c4a1d" stroke-width="0.9" stroke-linejoin="round"/>
        <path d="M 3 23 L 7.5 18 L 9 23.2 Z" fill="#f7d5a8"/>
        <path d="M 11.5 24 L 18.5 13.5 L 17.5 22 Z" fill="#d99a5e"/>
        <path d="M 7.5 18 L 12 19.5 L 10.5 24.5 L 9 23.2 Z" fill="#a86228"/>
        <path d="M 18.5 13.5 L 24 16.5 L 22 23.5 L 17.5 22 Z" fill="#9a4e1c"/>
        <path d="M 24 16.5 L 30.5 21.5 L 21.5 25 L 22 23.5 Z" fill="#b86b32"/>
        <polyline points="1.5,23.5 11,26 21.5,25 30.5,21.5" fill="none" stroke="#6b3a12" stroke-width="1.1" stroke-linejoin="round"/>`;
    case 'pond':
      return `
        <path d="M 2 16.5 C 2 11.5 8 9.2 15.5 9.2 C 21.5 9.2 26.5 11.2 29.8 14.2 C 31.2 15.8 30.2 18.8 26.8 20.5 C 22 22.8 12.5 23.8 6.5 21.2 C 3.2 19.8 2 18.5 2 16.5 Z" fill="#16a34a" stroke="#15803d" stroke-width="1.1"/>
        <path d="M 5.8 16.2 C 6 13 10.5 11.5 16 11.6 C 21 11.7 25 13.2 26.5 15.5 C 27.2 16.8 25.5 18.8 22.8 19.6 C 18.5 20.9 11.8 21.2 8.2 19.4 C 6.4 18.5 5.6 17.5 5.8 16.2 Z" fill="#38bdf8" stroke="#0f766e" stroke-width="0.8"/>
        <path d="M 8.5 15.5 C 10.5 13.8 16.5 13.6 21 14.8 C 23 15.3 23.5 16.8 21.5 17.5 C 17.5 18.8 11.5 18.5 9 17.1 C 8.2 16.7 8 15.9 8.5 15.5 Z" fill="#bae6fd" fill-opacity="0.75"/>`;
    case 'watercourse':
      return `
        <rect x="1" y="10.5" width="30" height="11" rx="2" fill="#8c6239"/>
        <rect x="1" y="12.6" width="30" height="6.8" fill="#67e8f9"/>
        <line x1="2" y1="14.4" x2="30" y2="14.4" stroke="#0e7490" stroke-width="0.8" stroke-dasharray="3 4" stroke-opacity="0.6"/>
        <line x1="2" y1="17.8" x2="30" y2="17.8" stroke="#0e7490" stroke-width="0.8" stroke-dasharray="3 4" stroke-opacity="0.6"/>
        <line x1="2.5" y1="16" x2="29.5" y2="16" stroke="#ecfeff" stroke-width="1.2" stroke-dasharray="5 6" stroke-linecap="round"/>`;
    case 'market':
      return `
        <rect x="2" y="9.5" width="28" height="15.5" fill="#e5d9c5" stroke="#6b5b47" stroke-width="1.1"/>
        <rect x="1.5" y="8" width="29" height="2.5" fill="#c4b293" stroke="#6b5b47" stroke-width="0.9"/>
        <rect x="2.5" y="10.5" width="27" height="4.2" fill="#6b5d47"/>
        <line x1="4.5" y1="12.6" x2="10.5" y2="12.6" stroke="#d6c3a5" stroke-width="0.9"/>
        <line x1="13" y1="12.6" x2="19" y2="12.6" stroke="#d6c3a5" stroke-width="0.9"/>
        <line x1="21.5" y1="12.6" x2="27.5" y2="12.6" stroke="#d6c3a5" stroke-width="0.9"/>
        <rect x="3.8" y="16.5" width="7" height="8.5" fill="#f5f0e6" stroke="#6b5b47" stroke-width="0.9"/>
        <rect x="12.5" y="16.5" width="7" height="8.5" fill="#f5f0e6" stroke="#6b5b47" stroke-width="0.9"/>
        <rect x="21.2" y="16.5" width="7" height="8.5" fill="#f5f0e6" stroke="#6b5b47" stroke-width="0.9"/>
        <line x1="4.6" y1="19" x2="10" y2="19" stroke="#a89882" stroke-width="0.7" stroke-dasharray="1.4 1"/>
        <line x1="4.6" y1="21.8" x2="10" y2="21.8" stroke="#a89882" stroke-width="0.7" stroke-dasharray="1.4 1"/>
        <line x1="13.3" y1="19" x2="18.7" y2="19" stroke="#a89882" stroke-width="0.7" stroke-dasharray="1.4 1"/>
        <line x1="13.3" y1="21.8" x2="18.7" y2="21.8" stroke="#a89882" stroke-width="0.7" stroke-dasharray="1.4 1"/>
        <line x1="22" y1="19" x2="27.4" y2="19" stroke="#a89882" stroke-width="0.7" stroke-dasharray="1.4 1"/>
        <line x1="22" y1="21.8" x2="27.4" y2="21.8" stroke="#a89882" stroke-width="0.7" stroke-dasharray="1.4 1"/>`;
    case 'petrol_pump':
      return `
        <rect x="6.5" y="4.5" width="13.5" height="22.5" rx="1.2" fill="#93c5fd" stroke="#1e3a8a" stroke-width="1.1"/>
        <rect x="8.5" y="6.5" width="9.5" height="5.2" fill="#f8fafc" stroke="#1e3a8a" stroke-width="0.9"/>
        <line x1="7.5" y1="13.8" x2="19" y2="13.8" stroke="#2563eb" stroke-width="0.8"/>
        <rect x="5.5" y="26.2" width="15.5" height="2.2" fill="#60a5fa" stroke="#1e3a8a" stroke-width="0.9"/>
        <path d="M 20 10.5 C 23.2 10.5 23.5 14 24.4 20.5 L 25.2 26" fill="none" stroke="#334155" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M 23.8 25.2 L 26.2 25.2 L 26.8 28 L 24.6 28 Z" fill="#64748b" stroke="#1e293b" stroke-width="0.8" stroke-linejoin="round"/>`;
    case 'railway':
      return `
        <path d="M 1.5 13 C 10 10.5 22 10.5 30.5 13" fill="none" stroke="#111827" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M 1.5 21 C 10 18.5 22 18.5 30.5 21" fill="none" stroke="#111827" stroke-width="1.6" stroke-linecap="round"/>
        <line x1="4.2" y1="8.8" x2="5.4" y2="24.5" stroke="#111827" stroke-width="1.4" stroke-linecap="round"/>
        <line x1="9.8" y1="7.6" x2="10.5" y2="23.2" stroke="#111827" stroke-width="1.4" stroke-linecap="round"/>
        <line x1="15.5" y1="7.2" x2="15.8" y2="22.8" stroke="#111827" stroke-width="1.4" stroke-linecap="round"/>
        <line x1="21.2" y1="7.5" x2="21.1" y2="23.2" stroke="#111827" stroke-width="1.4" stroke-linecap="round"/>
        <line x1="26.8" y1="8.5" x2="26.1" y2="24.5" stroke="#111827" stroke-width="1.4" stroke-linecap="round"/>`;
    case 'tower':
      return `
        <line x1="11" y1="29" x2="14.4" y2="3.5" stroke="#475569" stroke-width="1.1"/>
        <line x1="21" y1="29" x2="17.6" y2="3.5" stroke="#475569" stroke-width="1.1"/>
        <line x1="14.4" y1="3.5" x2="17.6" y2="3.5" stroke="#475569" stroke-width="0.9"/>
        <line x1="13.8" y1="7.8" x2="18.2" y2="7.8" stroke="#475569" stroke-width="0.8"/>
        <line x1="13.3" y1="12.1" x2="18.7" y2="12.1" stroke="#475569" stroke-width="0.8"/>
        <line x1="12.7" y1="16.4" x2="19.3" y2="16.4" stroke="#475569" stroke-width="0.8"/>
        <line x1="12.1" y1="20.8" x2="19.9" y2="20.8" stroke="#475569" stroke-width="0.8"/>
        <line x1="11.6" y1="25" x2="20.4" y2="25" stroke="#475569" stroke-width="0.8"/>
        <line x1="11" y1="29" x2="21" y2="29" stroke="#475569" stroke-width="1"/>
        <line x1="14.4" y1="3.5" x2="18.2" y2="7.8" stroke="#64748b" stroke-width="0.65"/>
        <line x1="17.6" y1="3.5" x2="13.8" y2="7.8" stroke="#64748b" stroke-width="0.65"/>
        <line x1="13.8" y1="7.8" x2="18.7" y2="12.1" stroke="#64748b" stroke-width="0.65"/>
        <line x1="18.2" y1="7.8" x2="13.3" y2="12.1" stroke="#64748b" stroke-width="0.65"/>
        <line x1="13.3" y1="12.1" x2="19.3" y2="16.4" stroke="#64748b" stroke-width="0.65"/>
        <line x1="18.7" y1="12.1" x2="12.7" y2="16.4" stroke="#64748b" stroke-width="0.65"/>
        <line x1="12.7" y1="16.4" x2="19.9" y2="20.8" stroke="#64748b" stroke-width="0.65"/>
        <line x1="19.3" y1="16.4" x2="12.1" y2="20.8" stroke="#64748b" stroke-width="0.65"/>
        <line x1="12.1" y1="20.8" x2="20.4" y2="25" stroke="#64748b" stroke-width="0.65"/>
        <line x1="19.9" y1="20.8" x2="11.6" y2="25" stroke="#64748b" stroke-width="0.65"/>
        <line x1="11.6" y1="25" x2="21" y2="29" stroke="#64748b" stroke-width="0.65"/>
        <line x1="20.4" y1="25" x2="11" y2="29" stroke="#64748b" stroke-width="0.65"/>`;
    case 'hotel':
      return `
        <rect x="3" y="3" width="26" height="26" rx="4" fill="#1e40af"/>
        <path d="M 9.2 11 L 20.4 11 L 20.4 17.5 C 20.4 20.2 18.2 21.8 14.8 21.8 C 11.4 21.8 9.2 20.2 9.2 17.5 Z" fill="#ffffff"/>
        <path d="M 20.2 12.6 L 22.8 12.6 C 24 12.6 24.4 13.4 24.4 14.8 C 24.4 16.2 24 17.1 22.8 17.1 L 20.2 17.1" fill="none" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="6.8" y="22.8" width="18.4" height="2.2" rx="1.1" fill="#ffffff"/>`;
    case 'transit_point': {
      const teamText = (symbolLabel && symbolLabel.trim()) || 'T';
      const len = teamText.length;
      const fs =
        len <= 1 ? 15.5 : len === 2 ? 12.5 : len === 3 ? 10 : len === 4 ? 8.4 : 7.2;
      const tyBaseline = (16 + fs * 0.35).toFixed(2);
      return `
        <circle cx="16" cy="16" r="13.5" fill="#ffffff" stroke="#14b8a6" stroke-width="2.4"/>
        <text x="16" y="${tyBaseline}" text-anchor="middle" fill="#1d4ed8" font-size="${fs}" font-weight="700" font-family="DM Sans, sans-serif">${escXml(teamText)}</text>`;
    }
    case 'aic_point': {
      const aicText = (symbolLabel && symbolLabel.trim()) || 'AIC';
      const len = aicText.length;
      const fs = len <= 3 ? 10.5 : len <= 5 ? 8.6 : len === 6 ? 7.4 : 6.4;
      const tyBaseline = (16 + fs * 0.35).toFixed(2);
      return `
        <rect x="1.5" y="5" width="29" height="22" rx="11" ry="11" fill="#ea580c" stroke="#9a3412" stroke-width="1.8"/>
        <text x="16" y="${tyBaseline}" text-anchor="middle" fill="#ffffff" font-size="${fs}" font-weight="700" font-family="DM Sans, sans-serif">${escXml(aicText)}</text>`;
    }
    case 'canal':
      return `
        <path d="M 1 19 C 7 11 13 23 18 16 C 23 9 27 17 31 12" fill="none" stroke="#1d4ed8" stroke-width="7.8" stroke-linecap="round"/>
        <path d="M 1 19 C 7 11 13 23 18 16 C 23 9 27 17 31 12" fill="none" stroke="#93c5fd" stroke-width="4.6" stroke-linecap="round"/>
        <path d="M 4 17.2 C 8 13.5 13 19.2 17.5 15.5" fill="none" stroke="#eff6ff" stroke-width="1" stroke-linecap="round"/>
        <path d="M 21.5 13.5 C 25 11 27.5 14 29.5 12.5" fill="none" stroke="#eff6ff" stroke-width="1" stroke-linecap="round"/>`;
    case 'water_tank':
      return `
        <line x1="10" y1="15" x2="8" y2="28" stroke="#1d4ed8" stroke-width="2"/>
        <line x1="22" y1="15" x2="24" y2="28" stroke="#1d4ed8" stroke-width="2"/>
        <line x1="9" y1="22" x2="23" y2="22" stroke="#1d4ed8" stroke-width="1.4"/>
        <rect x="7" y="6" width="18" height="10" rx="2" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.8"/>
        <ellipse cx="16" cy="6" rx="9" ry="2.2" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.4"/>`;
    case 'compass':
      return `
        <g transform="translate(16,16) scale(0.285)">
          <text x="0" y="-44" text-anchor="middle" fill="#111827" font-size="16" font-weight="700" font-family="DM Sans, sans-serif">N</text>
          <text x="0" y="56" text-anchor="middle" fill="#111827" font-size="16" font-weight="700" font-family="DM Sans, sans-serif">S</text>
          <text x="52" y="6" text-anchor="middle" fill="#111827" font-size="16" font-weight="700" font-family="DM Sans, sans-serif">E</text>
          <text x="-53" y="6" text-anchor="middle" fill="#111827" font-size="16" font-weight="700" font-family="DM Sans, sans-serif">W</text>
          <line x1="0" y1="-34" x2="0" y2="34" stroke="#111827" stroke-width="1.6"/>
          <line x1="-34" y1="0" x2="34" y2="0" stroke="#111827" stroke-width="1.6"/>
          <circle cx="0" cy="0" r="16" fill="#f3f4f6" stroke="#c8237e" stroke-width="1.2"/>
          <path d="M 0 -13 L 3.6 -3.6 L 13 0 L 3.6 3.6 L 0 13 L -3.6 3.6 L -13 0 L -3.6 -3.6 Z" fill="#d1d5db" stroke="#111827" stroke-width="1.2"/>
        </g>`;
  }
}

function renderObjectTransform(obj: MapObject): string {
  const parts = [`translate(${obj.x},${obj.y})`];
  if (obj.rotation) parts.push(`rotate(${obj.rotation})`);
  const sx = obj.scaleX ?? 1;
  const sy = obj.scaleY ?? 1;
  if (sx !== 1 || sy !== 1) parts.push(`scale(${sx},${sy})`);
  return parts.join(' ');
}

function renderObjectSvg(
  obj: MapObject,
  allObjects?: MapObject[],
  settlementCountMap?: Map<string, number>
): string {
  if (!obj.visible) return '';
  const tf = renderObjectTransform(obj);
  const op = obj.opacity !== undefined && obj.opacity < 1 ? ` opacity="${obj.opacity}"` : '';

  if (obj.type === 'text') {
    const t = obj as TextObject;
    const isUrdu =
      t.direction === 'rtl' || /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(t.text);
    const lines = (t.text || '').split('\n');
    const lineH = t.fontSize * (isUrdu ? 1.65 : 1.25);
    const anchor =
      t.align === 'center' ? 'middle' : t.align === 'right' || isUrdu ? 'end' : 'start';
    const tx =
      anchor === 'middle' ? t.width / 2 : anchor === 'end' ? t.width : 0;
    const weight = t.fontStyle.includes('bold') ? '700' : '400';
    const fstyle = t.fontStyle.includes('italic') ? 'italic' : 'normal';
    const box = measureTextBackgroundBox(t);
    const measuredW = Math.max(4, box.width - 8);
    let rectX = -4;
    if (anchor === 'end') rectX = t.width - measuredW - 4;
    else if (anchor === 'middle') rectX = (t.width - measuredW) / 2 - 4;
    const bg =
      t.showBackground && t.text.trim().length > 0
        ? `<rect x="${rectX}" y="0" width="${box.width}" height="${box.height}" rx="3" ry="3"${svgPaintAttrs('fill', t.backgroundColor || '#ffffff')} stroke="#0f172a" stroke-opacity="0.16" stroke-width="0.6" fill-opacity="0.96"/>`
        : '';
    const textElems = lines
      .map(
        (ln, i) =>
          `<text x="${tx}" y="${(t.fontSize + i * lineH).toFixed(2)}" font-family="${escXml(t.fontFamily)}" font-size="${t.fontSize}" font-weight="${weight}" font-style="${fstyle}"${svgPaintAttrs('fill', t.fill)} text-anchor="${anchor}">${escXml(ln)}</text>`
      )
      .join('');
    return `<g id="${escXml(obj.id)}" transform="${tf}"${op}>${bg}${textElems}</g>`;
  }

  if (obj.type === 'house') {
    const h = obj as HouseObject;
    const statusMap = {
      start: { stroke: '#1129c6', fill: '#dbeafe', badge: '#1129c6', text: 'S' },
      end: { stroke: '#dc1e1e', fill: '#fee2e2', badge: '#dc1e1e', text: 'E' },
      refusal: { stroke: '#dc2626', fill: '#fef2f2', badge: '#dc2626', text: 'R' },
      locked: { stroke: '#6b7280', fill: '#f3f4f6', badge: '#4b5563', text: 'L' },
      cvs: { stroke: '#7f4ca5', fill: '#f3e8ff', badge: '#7f4ca5', text: 'C' },
      normal: { stroke: h.strokeColor || '#b87344', fill: h.fillColor || '#fff8f1', badge: '', text: '' },
    };
    const c = statusMap[h.status] || statusMap.normal;
    const sc = h.size / 32;
    const half = h.size / 2;
    let numX = 0;
    let numY = half + h.numberFontSize;
    let anchor = 'middle';
    if (h.numberPosition === 'top') numY = -half - 4;
    else if (h.numberPosition === 'inside') {
      const bodyCenterY = h.size * ((20.75 - 16) / 32);
      numY = bodyCenterY + h.numberFontSize * 0.35;
    } else if (h.numberPosition === 'right') {
      numX = half + 4;
      numY = h.numberFontSize * 0.35;
      anchor = 'start';
    }
    const isStartEnd = h.status === 'start' || h.status === 'end';
    const badgeR = isStartEnd ? 9.5 : 6.5;
    const badgeFont = isStartEnd ? 12 : 8;
    const badgeTy = isStartEnd ? 4.2 : 3;
    const badge = c.badge
      ? `<g transform="translate(${half - 3},${-half + 3})"><circle r="${badgeR}" fill="${c.badge}"/><text y="${badgeTy}" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="${badgeFont}" font-weight="700" fill="#fff">${c.text}</text></g>`
      : '';
    return `<g id="${escXml(obj.id)}" transform="${tf}"${op}>
      <g transform="scale(${sc}) translate(-16,-16)">${renderSymbolSvgBody('house_hold', c.stroke, c.fill)}</g>
      ${badge}
      <text x="${numX}" y="${numY}" text-anchor="${anchor}" font-family="IBM Plex Mono, DM Sans, sans-serif" font-size="${h.numberFontSize}" font-weight="700" fill="${h.status === 'refusal' ? '#dc2626' : '#111827'}">${h.houseNumber}</text>
    </g>`;
  }

  if (obj.type === 'symbol') {
    const s = obj as SymbolObject;
    const sc = s.size / 32;
    const baseLabel = (s.label || '').trim();
    const countVal =
      s.symbolKind === 'settlement' && settlementCountMap?.has(s.id)
        ? settlementCountMap.get(s.id)
        : undefined;
    const displayLabel =
      countVal !== undefined
        ? baseLabel
          ? `${baseLabel} (${countVal})`
          : `(${countVal})`
        : baseLabel;
    const flipAbove = allObjects ? shouldFlipSymbolLabelAbove(s, allObjects) : false;
    const labelFontSize = s.labelFontSize || 11;
    const labelY = flipAbove ? -(s.size / 2 + 6) : s.size / 2 + labelFontSize + 2;
    const label =
      s.symbolKind !== 'transit_point' && s.symbolKind !== 'aic_point' && displayLabel
        ? `<text x="0" y="${labelY}" text-anchor="middle" font-family="DM Sans, Noto Naskh Arabic, Noto Sans Arabic, Tahoma, Arial, sans-serif" font-size="${labelFontSize}" font-weight="700" fill="#111827">${escXml(displayLabel)}</text>`
        : '';
    return `<g id="${escXml(obj.id)}" transform="${tf}"${op}>
      <g transform="scale(${sc}) translate(-16,-16)">${renderSymbolSvgBody(s.symbolKind, s.color, undefined, s.label)}</g>
      ${label}
    </g>`;
  }

  if (obj.type === 'line') {
    const l = obj as LineObject;
    const toPtsAttr = (flat: number[]) => {
      const out: string[] = [];
      for (let i = 0; i + 1 < flat.length; i += 2) {
        out.push(`${flat[i]},${flat[i + 1]}`);
      }
      return out.join(' ');
    };
    const ptsAttr = toPtsAttr(l.points);

    if (isLinearSymbolLineKind(l.lineKind)) {
      const w = Math.max(4, l.strokeWidth);
      if (l.lineKind === 'road') {
        const { left, right } = computeOffsetPolylines(l.points, w * 0.4);
        const edgeW = Math.max(0.75, w * 0.075);
        const centerW = Math.max(1.1, w * 0.1);
        const dashA = Math.max(7, w * 0.8);
        const dashB = Math.max(6, w * 0.65);
        const leftSvg = left.length >= 4 ? `<polyline points="${toPtsAttr(left)}" fill="none" stroke="#f8fafc" stroke-width="${edgeW}" stroke-linecap="butt" stroke-linejoin="round"/>` : '';
        const rightSvg = right.length >= 4 ? `<polyline points="${toPtsAttr(right)}" fill="none" stroke="#f8fafc" stroke-width="${edgeW}" stroke-linecap="butt" stroke-linejoin="round"/>` : '';
        return `<g id="${escXml(obj.id)}" transform="${tf}"${op}>
          <polyline points="${ptsAttr}" fill="none" stroke="#4f6372" stroke-width="${w}" stroke-linecap="butt" stroke-linejoin="round"/>
          ${leftSvg}
          ${rightSvg}
          <polyline points="${ptsAttr}" fill="none" stroke="#f8fafc" stroke-width="${centerW}" stroke-dasharray="${dashA} ${dashB}" stroke-linecap="butt" stroke-linejoin="round"/>
        </g>`;
      }
      if (l.lineKind === 'street') {
        const innerW = Math.max(2, w - Math.max(2, w * 0.28));
        return `<g id="${escXml(obj.id)}" transform="${tf}"${op}>
          <polyline points="${ptsAttr}" fill="none" stroke="#ea580c" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>
          <polyline points="${ptsAttr}" fill="none" stroke="#fde047" stroke-width="${innerW}" stroke-linecap="round" stroke-linejoin="round"/>
        </g>`;
      }
      if (l.lineKind === 'canal') {
        const dashA = Math.max(8, w * 1.1);
        const dashB = Math.max(10, w * 1.4);
        return `<g id="${escXml(obj.id)}" transform="${tf}"${op}>
          <polyline points="${ptsAttr}" fill="none" stroke="#1d4ed8" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>
          <polyline points="${ptsAttr}" fill="none" stroke="#93c5fd" stroke-width="${Math.max(2, w * 0.6)}" stroke-linecap="round" stroke-linejoin="round"/>
          <polyline points="${ptsAttr}" fill="none" stroke="#eff6ff" stroke-width="${Math.max(1, w * 0.14)}" stroke-dasharray="${dashA} ${dashB}" stroke-linecap="round" stroke-linejoin="round"/>
        </g>`;
      }
      if (l.lineKind === 'watercourse') {
        const { left, right } = computeOffsetPolylines(l.points, w * 0.28);
        const rippleW = Math.max(0.75, w * 0.08);
        const flowW = Math.max(1, w * 0.13);
        const flowA = Math.max(6, w * 0.65);
        const flowB = Math.max(7, w * 0.8);
        const leftSvg = left.length >= 4 ? `<polyline points="${toPtsAttr(left)}" fill="none" stroke="#0e7490" stroke-width="${rippleW}" stroke-dasharray="3 4.5" stroke-opacity="0.55" stroke-linecap="round" stroke-linejoin="round"/>` : '';
        const rightSvg = right.length >= 4 ? `<polyline points="${toPtsAttr(right)}" fill="none" stroke="#0e7490" stroke-width="${rippleW}" stroke-dasharray="3 4.5" stroke-opacity="0.55" stroke-linecap="round" stroke-linejoin="round"/>` : '';
        return `<g id="${escXml(obj.id)}" transform="${tf}"${op}>
          <polyline points="${ptsAttr}" fill="none" stroke="#8c6239" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>
          <polyline points="${ptsAttr}" fill="none" stroke="#67e8f9" stroke-width="${Math.max(2.6, w - 2.4)}" stroke-linecap="round" stroke-linejoin="round"/>
          ${leftSvg}
          ${rightSvg}
          <polyline points="${ptsAttr}" fill="none" stroke="#ecfeff" stroke-width="${flowW}" stroke-dasharray="${flowA} ${flowB}" stroke-linecap="round" stroke-linejoin="round"/>
        </g>`;
      }
      // railway
      const railHalf = w * 0.36;
      const railStroke = Math.max(1.4, w * 0.17);
      const tieHalf = w * 0.62;
      const tieSpacing = Math.max(8, w * 0.92);
      const tieStroke = Math.max(1.2, w * 0.15);
      const { left, right } = computeOffsetPolylines(l.points, railHalf);
      const ties = computeRailwayTies(l.points, tieSpacing, tieHalf);
      const tiesSvg = ties
        .map((s) => `<line x1="${s[0].toFixed(1)}" y1="${s[1].toFixed(1)}" x2="${s[2].toFixed(1)}" y2="${s[3].toFixed(1)}" stroke="#111827" stroke-width="${tieStroke}" stroke-linecap="round"/>`)
        .join('');
      const leftRail = left.length >= 4 ? `<polyline points="${toPtsAttr(left)}" fill="none" stroke="#111827" stroke-width="${railStroke}" stroke-linecap="round" stroke-linejoin="round"/>` : '';
      const rightRail = right.length >= 4 ? `<polyline points="${toPtsAttr(right)}" fill="none" stroke="#111827" stroke-width="${railStroke}" stroke-linecap="round" stroke-linejoin="round"/>` : '';
      return `<g id="${escXml(obj.id)}" transform="${tf}"${op}>${tiesSvg}${leftRail}${rightRail}</g>`;
    }

    const dash = getDashArray(l.lineStyle, l.strokeWidth, l.lineKind);
    const dashAttr = dash.length ? ` stroke-dasharray="${dash.join(' ')}"` : '';
    const strokeAttrs = svgPaintAttrs('stroke', l.stroke || '#111827');

    if (l.lineKind === 'double_arrow') {
      const tracks = computeDoubleArrowTracks(l.points, l.strokeWidth);
      const arrowLen = Math.max(5, l.strokeWidth * 2.0);
      const arrowW = Math.max(4.6, l.strokeWidth * 1.75);
      const fwdTrim = trimLineEndForArrow(tracks.forward, arrowLen * 0.72);
      const bwdTrim = trimLineEndForArrow(tracks.backward, arrowLen * 0.72);
      const fn = tracks.forward.length;
      const bn = tracks.backward.length;
      const fwdArrow =
        fn >= 4
          ? renderArrowPolygonFromSegment(
              tracks.forward[fn - 4],
              tracks.forward[fn - 3],
              tracks.forward[fn - 2],
              tracks.forward[fn - 1],
              arrowLen,
              arrowW,
              l.stroke
            )
          : '';
      const bwdArrow =
        bn >= 4
          ? renderArrowPolygonFromSegment(
              tracks.backward[bn - 4],
              tracks.backward[bn - 3],
              tracks.backward[bn - 2],
              tracks.backward[bn - 1],
              arrowLen,
              arrowW,
              l.stroke
            )
          : '';
      return `<g id="${escXml(obj.id)}" transform="${tf}"${op}><polyline points="${toPtsAttr(fwdTrim)}" fill="none"${strokeAttrs} stroke-width="${l.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${dashAttr}/>${fwdArrow}<polyline points="${toPtsAttr(bwdTrim)}" fill="none"${strokeAttrs} stroke-width="${l.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${dashAttr}/>${bwdArrow}</g>`;
    }

    const arrowLen = Math.max(5.5, l.strokeWidth * 2.2);
    const arrowW = Math.max(5, l.strokeWidth * 1.85);
    const drawPoints =
      l.arrowEnd && !l.closed ? trimLineEndForArrow(l.points, arrowLen * 0.72) : l.points;
    const n = l.points.length;
    const endArrowPoly =
      l.arrowEnd && !l.closed && n >= 4
        ? renderArrowPolygonFromSegment(
            l.points[n - 4],
            l.points[n - 3],
            l.points[n - 2],
            l.points[n - 1],
            arrowLen,
            arrowW,
            l.stroke
          )
        : '';
    const tag = l.closed ? 'polygon' : 'polyline';
    const startChevron = l.arrowStart
      ? computeStartChevronPoints(l.points, l.strokeWidth)
      : null;
    const startChevronSvg = startChevron
      ? `<polyline points="${toPtsAttr(startChevron)}" fill="none"${strokeAttrs} stroke-width="${Math.max(1.8, l.strokeWidth * 0.9)}" stroke-linecap="round" stroke-linejoin="round"/>`
      : '';
    return `<g id="${escXml(obj.id)}" transform="${tf}"${op}><${tag} points="${toPtsAttr(drawPoints)}" fill="none"${strokeAttrs} stroke-width="${l.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${dashAttr}/>${endArrowPoly}${startChevronSvg}</g>`;
  }

  if (obj.type === 'shape') {
    const sh = obj as ShapeObject;
    const fillAttrs = svgPaintAttrs('fill', sh.fill || 'none');
    const strokeAttrs = svgPaintAttrs('stroke', sh.stroke || '#000000');
    if (sh.shapeKind === 'rectangle') {
      return `<g id="${escXml(obj.id)}" transform="${tf}"${op}><rect width="${sh.width}" height="${sh.height}" rx="2" ry="2"${fillAttrs}${strokeAttrs} stroke-width="${sh.strokeWidth}"/></g>`;
    }
    if (sh.shapeKind === 'circle') {
      const r = Math.max(8, Math.min(sh.width, sh.height) / 2);
      return `<g id="${escXml(obj.id)}" transform="${tf}"${op}><circle cx="${r}" cy="${r}" r="${r}"${fillAttrs}${strokeAttrs} stroke-width="${sh.strokeWidth}"/></g>`;
    }
    if (sh.shapeKind === 'ellipse') {
      return `<g id="${escXml(obj.id)}" transform="${tf}"${op}><ellipse cx="${sh.width / 2}" cy="${sh.height / 2}" rx="${Math.max(4, sh.width / 2)}" ry="${Math.max(4, sh.height / 2)}"${fillAttrs}${strokeAttrs} stroke-width="${sh.strokeWidth}"/></g>`;
    }
    if (sh.points && sh.points.length >= 4) {
      const pts: string[] = [];
      for (let i = 0; i < sh.points.length; i += 2) {
        pts.push(`${sh.points[i]},${sh.points[i + 1]}`);
      }
      const tag = sh.closed ? 'polygon' : 'polyline';
      return `<g id="${escXml(obj.id)}" transform="${tf}"${op}><${tag} points="${pts.join(' ')}"${sh.closed ? fillAttrs : ' fill="none"'}${strokeAttrs} stroke-width="${sh.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    }
  }
  return '';
}

function renderTemplateSvg(page: MapPage): string {
  const layout = getPageLayout(getPageOrientation(page));
  const isPortrait = layout.isPortrait;
  const infoPos = page.templateOffsets?.infoPanel || layout.defaultOffsets.infoPanel;
  const compassPos = page.templateOffsets?.compass || layout.defaultOffsets.compass;
  const legendPos = page.templateOffsets?.legend || layout.defaultOffsets.legend;
  const headerPos = page.templateOffsets?.header || layout.defaultOffsets.header;
  const housesText =
    page.fields.housesOverride.trim() !== ''
      ? page.fields.housesOverride
      : String(countHouses(page));
  const schMText =
    page.fields.schM.trim() !== ''
      ? page.fields.schM
      : String(countSchoolsAndMadarsas(page));

  const cleanAicNo = (page.fields.aicNo || '').trim().replace(/^[-:\s]+/, '');
  const aicPrefix = cleanAicNo ? `AIC-${cleanAicNo}` : 'AIC';
  const aicNameX = cleanAicNo
    ? Math.min(92, 8 + 27 + cleanAicNo.length * 7.8 + 6)
    : 42;

  const infoRows: Array<{ label: string; value: string; isUc?: boolean; isAic?: boolean }> = [
    { label: page.fields.uc ? `U.C ${page.fields.uc}` : 'U.C:', value: '', isUc: true },
    { label: aicPrefix, value: page.fields.aic, isAic: true },
    { label: 'Team No:', value: page.fields.teamNo },
    { label: 'Day No:', value: page.fields.dayNo },
    { label: 'Houses #:', value: housesText },
    { label: 'Sch:/M #:', value: schMText },
  ];

  const rowHeight = isPortrait ? 31 : 26;
  const infoTitleY = isPortrait ? 34 : 30;
  const infoStartBaseline = isPortrait ? 57 : 49;
  const legendRowHeight = isPortrait ? 24.4 : 23.8;
  const legendTopPad = isPortrait ? 18 : 19;
  const legendColWidth = isPortrait ? layout.legendSize.width / 2 : layout.legendSize.width;
  const compassScale = layout.compassSize / 112;

  const rowsMarkup = infoRows
    .map((r, i) => {
      const ry = infoStartBaseline + i * rowHeight;
      if (r.isUc) {
        return `<text x="8" y="${ry}" font-family="DM Sans, Noto Sans Arabic, sans-serif" font-size="14.5" font-weight="700" fill="${page.fields.uc ? TEMPLATE_COLORS.titleBlue : '#475569'}">${escXml(r.label)}</text>`;
      }
      if (r.isAic) {
        return `<text x="8" y="${ry}" font-family="DM Sans, sans-serif" font-size="12.5" fill="#111827">${escXml(r.label)}</text>${
          r.value
            ? `\n      <text x="${aicNameX}" y="${ry}" font-family="DM Sans, Noto Sans Arabic, sans-serif" font-size="12.5" font-weight="700" fill="${TEMPLATE_COLORS.titleBlue}">${escXml(r.value)}</text>`
            : ''
        }`;
      }
      return `<text x="8" y="${ry}" font-family="DM Sans, sans-serif" font-size="12.5" fill="#111827">${escXml(r.label)}</text>
      <text x="78" y="${ry}" font-family="DM Sans, IBM Plex Mono, sans-serif" font-size="12.5" font-weight="700" fill="${TEMPLATE_COLORS.titleBlue}">${escXml(r.value)}</text>`;
    })
    .join('\n');

  const legendMarkup = getPageLegendItems(page.legendItems).map((item, idx) => {
    const col = isPortrait ? (idx < 9 ? 0 : 1) : 0;
    const rowIdx = isPortrait ? idx % 9 : idx;
    const colX = col * legendColWidth;
    const cy = legendTopPad + rowIdx * legendRowHeight;
    let icon = '';
    if (item.kind === 'line' && item.lineKind) {
      if (item.lineKind === 'road') {
        icon = `<rect x="10" y="${cy - 5.5}" width="46" height="11" fill="#4f6372"/>
          <line x1="10" y1="${cy - 4}" x2="56" y2="${cy - 4}" stroke="#f8fafc" stroke-width="0.9"/>
          <line x1="10" y1="${cy + 4}" x2="56" y2="${cy + 4}" stroke="#f8fafc" stroke-width="0.9"/>
          <line x1="11" y1="${cy}" x2="55" y2="${cy}" stroke="#f8fafc" stroke-width="1.2" stroke-dasharray="6 5"/>`;
      } else if (item.lineKind === 'street') {
        icon = `<line x1="10" y1="${cy}" x2="56" y2="${cy}" stroke="#ea580c" stroke-width="8" stroke-linecap="round"/>
          <line x1="10" y1="${cy}" x2="56" y2="${cy}" stroke="#fde047" stroke-width="5.6" stroke-linecap="round"/>`;
      } else if (item.lineKind === 'watercourse') {
        icon = `<rect x="10" y="${cy - 5}" width="46" height="10" rx="2" fill="#8c6239"/>
          <rect x="10" y="${cy - 3}" width="46" height="6" fill="#67e8f9"/>
          <line x1="11" y1="${cy}" x2="55" y2="${cy}" stroke="#ecfeff" stroke-width="1.1" stroke-dasharray="5 5" stroke-linecap="round"/>`;
      } else if (item.lineKind === 'canal') {
        icon = `<rect x="10" y="${cy - 5}" width="46" height="10" rx="4" fill="#1d4ed8"/>
          <rect x="11" y="${cy - 3}" width="44" height="6" rx="3" fill="#93c5fd"/>
          <line x1="13" y1="${cy}" x2="53" y2="${cy}" stroke="#eff6ff" stroke-width="1.1" stroke-dasharray="7 6" stroke-linecap="round"/>`;
      } else if (item.lineKind === 'railway') {
        const ties = [14, 21, 28, 35, 42, 49]
          .map((tx) => `<line x1="${tx}" y1="${cy - 5.5}" x2="${tx}" y2="${cy + 5.5}" stroke="#111827" stroke-width="1.3" stroke-linecap="round"/>`)
          .join('');
        icon = `${ties}<line x1="10" y1="${cy - 3}" x2="56" y2="${cy - 3}" stroke="#111827" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="10" y1="${cy + 3}" x2="56" y2="${cy + 3}" stroke="#111827" stroke-width="1.5" stroke-linecap="round"/>`;
      } else if (item.lineKind === 'double_arrow') {
        const p = LINE_PRESETS.double_arrow;
        icon = `<line x1="13" y1="${cy - 3.2}" x2="49" y2="${cy - 3.2}" stroke="${p.stroke}" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M 47.5 ${cy - 5.6} L 53.5 ${cy - 3.2} L 47.5 ${cy - 0.8} Z" fill="${p.stroke}"/>
          <line x1="17" y1="${cy + 3.2}" x2="53" y2="${cy + 3.2}" stroke="${p.stroke}" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M 18.5 ${cy + 0.8} L 12.5 ${cy + 3.2} L 18.5 ${cy + 5.6} Z" fill="${p.stroke}"/>`;
      } else {
        const p = LINE_PRESETS[item.lineKind];
        const dash = p.dash.length ? ` stroke-dasharray="${p.dash.join(' ')}"` : '';
        const legendW = item.lineKind === 'uc_boundary' ? 4 : Math.min(7, p.strokeWidth);
        icon = `<line x1="10" y1="${cy}" x2="${p.arrowEnd ? 49 : 56}" y2="${cy}" stroke="${p.stroke}" stroke-width="${legendW}" stroke-linecap="round"${dash}/>`;
        if (p.arrowEnd) {
          icon += `<path d="M 47 ${cy - 4} L 56 ${cy} L 47 ${cy + 4} Z" fill="${p.stroke}"/>`;
        }
      }
    } else if (item.kind === 'symbol' && item.symbolKind) {
      icon = `<g transform="translate(32,${cy}) scale(${22 / 32}) translate(-16,-16)">${renderSymbolSvgBody(item.symbolKind)}</g>`;
    }
    const inner = `${icon}<text x="64" y="${cy + 4}" font-family="DM Sans, sans-serif" font-size="11.5" font-weight="700" fill="#111827">${escXml(item.label)}</text>`;
    return colX > 0 ? `<g transform="translate(${colX},0)">${inner}</g>` : inner;
  }).join('\n');

  const headerMarkup = isPortrait
    ? `<text x="2" y="25" font-family="DM Sans, sans-serif" font-size="12" font-weight="700" fill="#111827">Village</text>
      <text x="48" y="25" font-family="DM Sans, Noto Naskh Arabic, Noto Sans Arabic, Tahoma, Arial, sans-serif" font-size="12" font-weight="700" fill="${TEMPLATE_COLORS.titleBlue}">${escXml(page.fields.villageName)}</text>
      <g transform="translate(178,0)">
        <text x="0" y="25" font-family="DM Sans, sans-serif" font-size="11.5" font-weight="700" fill="#111827">1st House</text>
        <g transform="translate(68,20) scale(${22 / 32}) translate(-16,-16)">${renderSymbolSvgBody('start_house')}</g>
        <path d="M 83 7 L 180 7 L 194 20 L 180 33 L 83 33 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
        <text x="88" y="24" font-family="DM Sans, Noto Sans Arabic, sans-serif" font-size="11" font-weight="700" fill="#1129c6">${escXml(page.fields.firstHouseLabel)}</text>
      </g>
      <g transform="translate(378,0)">
        <text x="0" y="25" font-family="DM Sans, sans-serif" font-size="11.5" font-weight="700" fill="#111827">End House</text>
        <g transform="translate(72,20) scale(${22 / 32}) translate(-16,-16)">${renderSymbolSvgBody('end_house')}</g>
        <rect x="87" y="7" width="105" height="26" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
        <text x="92" y="24" font-family="DM Sans, Noto Sans Arabic, sans-serif" font-size="11" font-weight="700" fill="#dc1e1e">${escXml(page.fields.endHouseLabel)}</text>
      </g>
      <g transform="translate(576,0)">
        <text x="0" y="25" font-family="DM Sans, sans-serif" font-size="11.5" font-weight="700" fill="#111827">CVS</text>
        <g transform="translate(42,20) scale(${24 / 32}) translate(-16,-16)">${renderSymbolSvgBody('cvs')}</g>
        <rect x="58" y="7" width="132" height="26" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
        <text x="63" y="24" font-family="DM Sans, Noto Sans Arabic, sans-serif" font-size="11" font-weight="700" fill="${TEMPLATE_COLORS.cvsPurple}">${escXml(page.fields.cvsLabel?.trim() || page.fields.endHouseLabel || '')}</text>
      </g>
      ${(() => {
        const dir = page.fields.direction || 'N';
        return `<g transform="translate(792,20)">
          <circle cx="0" cy="0" r="16.5" fill="#24457c" stroke="${TEMPLATE_COLORS.panelBorder}" stroke-width="1.2"/>
          <circle cx="0" cy="0" r="14" fill="none" stroke="#93c5fd" stroke-width="0.75" stroke-opacity="0.45"/>
          <path d="M 0 -14 L -4.2 -8.2 L 4.2 -8.2 Z" fill="#ffffff"/>
          <text x="0" y="8" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="12" font-weight="700" fill="#ffffff">${dir}</text>
        </g>`;
      })()}`
    : `<text x="4" y="25" font-family="DM Sans, sans-serif" font-size="13.5" font-weight="700" fill="#111827">Village</text>
      <text x="56" y="25" font-family="DM Sans, Noto Naskh Arabic, Noto Sans Arabic, Tahoma, Arial, sans-serif" font-size="13.5" font-weight="700" fill="${TEMPLATE_COLORS.titleBlue}">${escXml(page.fields.villageName)}</text>
      <g transform="translate(222,0)">
        <text x="0" y="25" font-family="DM Sans, sans-serif" font-size="13" font-weight="700" fill="#111827">1st House</text>
        <g transform="translate(80,20) scale(${24 / 32}) translate(-16,-16)">${renderSymbolSvgBody('start_house')}</g>
        <path d="M 96 7 L 218 7 L 232 20 L 218 33 L 96 33 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
        <text x="101" y="24" font-family="DM Sans, Noto Sans Arabic, sans-serif" font-size="12" font-weight="700" fill="#1129c6">${escXml(page.fields.firstHouseLabel)}</text>
      </g>
      <g transform="translate(464,0)">
        <text x="0" y="25" font-family="DM Sans, sans-serif" font-size="13" font-weight="700" fill="#111827">End House</text>
        <g transform="translate(86,20) scale(${24 / 32}) translate(-16,-16)">${renderSymbolSvgBody('end_house')}</g>
        <rect x="102" y="7" width="128" height="26" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
        <text x="107" y="24" font-family="DM Sans, Noto Sans Arabic, sans-serif" font-size="12" font-weight="700" fill="#dc1e1e">${escXml(page.fields.endHouseLabel)}</text>
      </g>
      <g transform="translate(704,0)">
        <text x="0" y="25" font-family="DM Sans, sans-serif" font-size="13" font-weight="700" fill="#111827">CVS</text>
        <g transform="translate(48,20) scale(${26 / 32}) translate(-16,-16)">${renderSymbolSvgBody('cvs')}</g>
        <rect x="65" y="7" width="159" height="26" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
        <text x="70" y="24" font-family="DM Sans, Noto Sans Arabic, sans-serif" font-size="12" font-weight="700" fill="${TEMPLATE_COLORS.cvsPurple}">${escXml(page.fields.cvsLabel?.trim() || page.fields.endHouseLabel || '')}</text>
      </g>
      ${(() => {
        const dir = page.fields.direction || 'N';
        return `<g transform="translate(956,20)">
          <circle cx="0" cy="0" r="17" fill="#24457c" stroke="${TEMPLATE_COLORS.panelBorder}" stroke-width="1.2"/>
          <circle cx="0" cy="0" r="14.5" fill="none" stroke="#93c5fd" stroke-width="0.75" stroke-opacity="0.45"/>
          <path d="M 0 -14 L -4.2 -8.2 L 4.2 -8.2 Z" fill="#ffffff"/>
          <text x="0" y="8" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="12" font-weight="700" fill="#ffffff">${dir}</text>
        </g>`;
      })()}`;

  return `<g id="master-template">
    <rect x="0" y="0" width="${layout.width}" height="${layout.height}" fill="#ffffff"/>
    <rect x="${PAGE_MARGIN}" y="${PAGE_MARGIN}" width="${layout.width - PAGE_MARGIN * 2}" height="${layout.height - PAGE_MARGIN * 2}" fill="none" stroke="${TEMPLATE_COLORS.outerBorder}" stroke-width="2"/>
    <g transform="translate(${infoPos.x},${infoPos.y})">
      <rect width="${layout.infoSize.width}" height="${layout.infoSize.height}" fill="#ffffff" stroke="${TEMPLATE_COLORS.panelBorder}" stroke-width="1.8"/>
      <text x="${layout.infoSize.width / 2}" y="${isPortrait ? 24 : 22}" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="${isPortrait ? 14 : 13.5}" font-weight="700" fill="${TEMPLATE_COLORS.titleBlue}">Polio Team Route Map</text>
      <line x1="0" y1="${infoTitleY}" x2="${layout.infoSize.width}" y2="${infoTitleY}" stroke="${TEMPLATE_COLORS.panelBorder}" stroke-width="0.8" stroke-opacity="0.3"/>
      ${rowsMarkup}
    </g>
    ${(() => {
      const o = getCompassOrientation(page.fields.direction || 'N');
      return `<g transform="translate(${compassPos.x},${compassPos.y}) scale(${compassScale})">
      <text x="0" y="-44" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="16" font-weight="700" fill="${o.top === 'N' ? '#dc1e1e' : '#111827'}">${o.top}</text>
      <text x="0" y="56" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="16" font-weight="700" fill="${o.bottom === 'N' ? '#dc1e1e' : '#111827'}">${o.bottom}</text>
      <text x="51" y="6" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="16" font-weight="700" fill="${o.right === 'N' ? '#dc1e1e' : '#111827'}">${o.right}</text>
      <text x="-53" y="6" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="16" font-weight="700" fill="${o.left === 'N' ? '#dc1e1e' : '#111827'}">${o.left}</text>
      <line x1="0" y1="-34" x2="0" y2="34" stroke="#111827" stroke-width="1.6"/>
      <line x1="-34" y1="0" x2="34" y2="0" stroke="#111827" stroke-width="1.6"/>
      <path d="M 0 -38 L -3.5 -30 L 3.5 -30 Z" fill="${o.top === 'N' ? '#dc1e1e' : '#111827'}"/>
      <path d="M 0 38 L -3.5 30 L 3.5 30 Z" fill="${o.bottom === 'N' ? '#dc1e1e' : '#111827'}"/>
      <path d="M 38 0 L 30 -3.5 L 30 3.5 Z" fill="${o.right === 'N' ? '#dc1e1e' : '#111827'}"/>
      <path d="M -38 0 L -30 -3.5 L -30 3.5 Z" fill="${o.left === 'N' ? '#dc1e1e' : '#111827'}"/>
      <circle cx="0" cy="0" r="16" fill="#f3f4f6" stroke="#c8237e" stroke-width="1.2"/>
      <circle cx="0" cy="0" r="13" fill="none" stroke="#111827" stroke-width="1"/>
      <path d="M 0 -13 L 3.6 -3.6 L 13 0 L 3.6 3.6 L 0 13 L -3.6 3.6 L -13 0 L -3.6 -3.6 Z" fill="#d1d5db" stroke="#111827" stroke-width="1.2"/>
      <g transform="rotate(${o.northAngle})">
        <path d="M 0 -13 L 3.6 -3.6 L 0 0 Z" fill="#dc1e1e" fill-opacity="0.65"/>
        <path d="M 0 -13 L -3.6 -3.6 L 0 0 Z" fill="#111827" fill-opacity="0.25"/>
      </g>
    </g>`;
    })()}
    <g transform="translate(${legendPos.x},${legendPos.y})">
      <rect width="${layout.legendSize.width}" height="${layout.legendSize.height}" fill="#ffffff" stroke="${TEMPLATE_COLORS.panelBorder}" stroke-width="1.8"/>
      ${isPortrait ? `<line x1="${legendColWidth}" y1="8" x2="${legendColWidth}" y2="${layout.legendSize.height - 8}" stroke="${TEMPLATE_COLORS.panelBorder}" stroke-width="0.8" stroke-opacity="0.22"/>` : ''}
      ${legendMarkup}
    </g>
    <g transform="translate(${headerPos.x},${headerPos.y})">
      ${headerMarkup}
    </g>
  </g>`;
}

/**
 * Exports a RouteMap Maker page as a 100% pure-vector SVG 1.1 A4 file
 * compatible with ConceptDraw / CorelDRAW / Illustrator / Inkscape,
 * with embedded lossless JSON metadata for perfect round-trip re-import.
 */
export function exportPageToSvg(page: MapPage, showSettlementCounts = false): string {
  const layout = getPageLayout(getPageOrientation(page));
  const order = getPageLayerOrder(page);
  const settlementCountMap = new Map<string, number>();
  if (showSettlementCounts) {
    const summary = computeSettlementCounts(page);
    for (const entry of summary.entries) {
      settlementCountMap.set(entry.settlement.id, entry.count);
    }
  }

  const layerGroupsMarkup = order
    .map((groupId: LayerGroupId) => {
      const gState = getLayerGroupState(page, groupId);
      if (!gState.visible) return '';
      const label = LAYER_GROUP_META[groupId].label;
      const items = page.objects.filter((o) => getObjectLayerGroup(o) === groupId);
      if (groupId === 'shapes') {
        items.sort((a, b) => {
          const aPoly = a.type === 'shape' && a.shapeKind === 'polygon' ? 0 : 1;
          const bPoly = b.type === 'shape' && b.shapeKind === 'polygon' ? 0 : 1;
          return aPoly - bPoly;
        });
      }
      const children = items
        .map((o) => renderObjectSvg(o, page.objects, settlementCountMap))
        .join('\n');
      return `<g id="layer-${groupId}" data-layer="${groupId}" data-label="${escXml(label)}">\n${children}\n</g>`;
    })
    .filter(Boolean)
    .join('\n');

  const { traceImage: _traceExcluded, ...exportPageMeta } = page;
  const safeJson = JSON.stringify(exportPageMeta).replace(/\]\]>/g, ']]]]><![CDATA[>');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" version="1.1" width="${layout.mmWidth}mm" height="${layout.mmHeight}mm" viewBox="0 0 ${layout.width} ${layout.height}">
  <title>${escXml(page.fields.villageName || page.name)} — RouteMap Maker</title>
  <metadata id="${METADATA_ID}"><![CDATA[${safeJson}]]></metadata>
  ${renderTemplateSvg(page)}
  ${layerGroupsMarkup}
</svg>`;
}

export async function downloadSvg(
  svgMarkup: string,
  filename: string
): Promise<SaveFileResult> {
  const safe = sanitizeFilename(filename);
  const fullName = `${safe}.svg`;
  return saveFileUniversal({
    filename: fullName,
    data: svgMarkup,
    mimeType: 'image/svg+xml',
    encoding: 'utf8',
    title: fullName,
  });
}

function parsePointsList(attr: string | null): number[] {
  if (!attr) return [];
  const nums = attr
    .trim()
    .split(/[\s,]+/)
    .map((n) => parseFloat(n))
    .filter((n) => !Number.isNaN(n));
  return nums.length % 2 === 0 ? nums : nums.slice(0, nums.length - 1);
}

type AffineMatrix = [number, number, number, number, number, number];

const IDENTITY_MATRIX: AffineMatrix = [1, 0, 0, 1, 0, 0];

function mulMatrix(m1: AffineMatrix, m2: AffineMatrix): AffineMatrix {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function applyMatrixPt(m: AffineMatrix, x: number, y: number): { x: number; y: number } {
  return {
    x: m[0] * x + m[2] * y + m[4],
    y: m[1] * x + m[3] * y + m[5],
  };
}

function matrixAvgScale(m: AffineMatrix): number {
  const sx = Math.hypot(m[0], m[1]);
  const sy = Math.hypot(m[2], m[3]);
  return Math.max(0.01, (sx + sy) / 2);
}

function parseSvgTransform(attr: string | null): AffineMatrix {
  if (!attr) return IDENTITY_MATRIX;
  let mat: AffineMatrix = IDENTITY_MATRIX;
  const cmdRegex = /([a-zA-Z]+)\s*\(([^)]*)\)/g;
  let match: RegExpExecArray | null;
  while ((match = cmdRegex.exec(attr)) !== null) {
    const fn = match[1].toLowerCase();
    const nums = match[2]
      .trim()
      .split(/[\s,]+/)
      .map(Number)
      .filter((n) => !Number.isNaN(n));
    let next: AffineMatrix | null = null;
    if (fn === 'matrix' && nums.length >= 6) {
      next = [nums[0], nums[1], nums[2], nums[3], nums[4], nums[5]];
    } else if (fn === 'translate' && nums.length >= 1) {
      next = [1, 0, 0, 1, nums[0], nums[1] ?? 0];
    } else if (fn === 'scale' && nums.length >= 1) {
      const sx = nums[0];
      const sy = nums[1] ?? sx;
      next = [sx, 0, 0, sy, 0, 0];
    } else if (fn === 'rotate' && nums.length >= 1) {
      const rad = (nums[0] * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      if (nums.length >= 3) {
        const cx = nums[1];
        const cy = nums[2];
        next = mulMatrix(
          [1, 0, 0, 1, cx, cy],
          mulMatrix([cos, sin, -sin, cos, 0, 0], [1, 0, 0, 1, -cx, -cy])
        );
      } else {
        next = [cos, sin, -sin, cos, 0, 0];
      }
    } else if (fn === 'skewx' && nums.length >= 1) {
      next = [1, 0, Math.tan((nums[0] * Math.PI) / 180), 1, 0, 0];
    } else if (fn === 'skewy' && nums.length >= 1) {
      next = [1, Math.tan((nums[0] * Math.PI) / 180), 0, 1, 0, 0];
    }
    if (next) {
      mat = mulMatrix(mat, next);
    }
  }
  return mat;
}

function parseSvgLengthPx(raw: string | null): number {
  if (!raw) return 0;
  const m = raw.trim().match(/^(-?[0-9]*\.?[0-9]+(?:e[-+]?[0-9]+)?)\s*(px|pt|pc|mm|cm|in)?$/i);
  if (!m) return parseFloat(raw) || 0;
  const val = parseFloat(m[1]);
  const unit = (m[2] || 'px').toLowerCase();
  switch (unit) {
    case 'pt':
      return (val * 96) / 72;
    case 'pc':
      return val * 16;
    case 'mm':
      return (val * 96) / 25.4;
    case 'cm':
      return (val * 96) / 2.54;
    case 'in':
      return val * 96;
    default:
      return val;
  }
}

interface InheritedSvgStyle {
  fill: string;
  stroke: string;
  strokeWidth: number;
  dashArray: string;
  opacity: number;
  fillOpacity: number;
  strokeOpacity: number;
  fontSize: number;
  fontWeight: string;
  fontStyle: string;
  textAnchor: string;
  display: string;
  visibility: string;
}

function parseCssRules(svgEl: Element): Map<string, Record<string, string>> {
  const map = new Map<string, Record<string, string>>();
  const styles = svgEl.querySelectorAll('style');
  styles.forEach((st) => {
    const css = (st.textContent || '').replace(/\/\*[\s\S]*?\*\//g, '');
    const ruleRe = /([^{}]+)\{([^}]*)\}/g;
    let m: RegExpExecArray | null;
    while ((m = ruleRe.exec(css)) !== null) {
      const selectors = m[1].split(',').map((s) => s.trim()).filter(Boolean);
      const decls: Record<string, string> = {};
      m[2].split(';').forEach((pair) => {
        const idx = pair.indexOf(':');
        if (idx === -1) return;
        const prop = pair.slice(0, idx).trim().toLowerCase();
        const val = pair.slice(idx + 1).trim();
        if (prop && val) decls[prop] = val;
      });
      selectors.forEach((sel) => {
        map.set(sel, { ...(map.get(sel) || {}), ...decls });
      });
    }
  });
  return map;
}

function buildGradientFillMap(svgEl: Element): Map<string, string> {
  const map = new Map<string, string>();
  svgEl.querySelectorAll('linearGradient, radialGradient').forEach((grad) => {
    const id = grad.getAttribute('id');
    if (!id) return;
    const stop = grad.querySelector('stop');
    if (!stop) return;
    let color = stop.getAttribute('stop-color') || '';
    const inline = stop.getAttribute('style') || '';
    const m = inline.match(/stop-color\s*:\s*([^;]+)/i);
    if (m) color = m[1].trim();
    if (color) map.set(id, color);
  });
  return map;
}

function resolveSvgPaint(
  raw: string,
  gradients: Map<string, string>
): string {
  const t = raw.trim();
  if (!t || t === 'none' || t === 'transparent') return 'none';
  const urlMatch = t.match(/^url\(\s*#([^)]+)\s*\)/i);
  if (urlMatch) {
    return gradients.get(urlMatch[1].trim()) || '#cbd5e1';
  }
  return t;
}

function resolveElementStyle(
  el: Element,
  parent: InheritedSvgStyle,
  cssRules: Map<string, Record<string, string>>,
  gradients: Map<string, string>
): InheritedSvgStyle {
  const collected: Record<string, string> = {};

  // 1. Tag / #id / .class CSS rules
  const tagRule = cssRules.get(el.tagName.toLowerCase());
  if (tagRule) Object.assign(collected, tagRule);

  const classAttr = el.getAttribute('class');
  if (classAttr) {
    classAttr
      .trim()
      .split(/\s+/)
      .forEach((cls) => {
        const clsRule = cssRules.get(`.${cls}`);
        if (clsRule) Object.assign(collected, clsRule);
      });
  }

  const idAttr = el.getAttribute('id');
  if (idAttr) {
    const idRule = cssRules.get(`#${idAttr}`);
    if (idRule) Object.assign(collected, idRule);
  }

  // 2. Presentation attributes
  const presAttrs = [
    'fill',
    'stroke',
    'stroke-width',
    'stroke-dasharray',
    'opacity',
    'fill-opacity',
    'stroke-opacity',
    'font-size',
    'font-weight',
    'font-style',
    'text-anchor',
    'display',
    'visibility',
  ];
  presAttrs.forEach((k) => {
    const v = el.getAttribute(k);
    if (v !== null && v !== '') collected[k] = v;
  });

  // 3. Inline style=""
  const inlineStyle = el.getAttribute('style');
  if (inlineStyle) {
    inlineStyle.split(';').forEach((pair) => {
      const idx = pair.indexOf(':');
      if (idx === -1) return;
      const prop = pair.slice(0, idx).trim().toLowerCase();
      const val = pair.slice(idx + 1).trim();
      if (prop && val) collected[prop] = val;
    });
  }

  const fill =
    collected.fill !== undefined
      ? resolveSvgPaint(collected.fill, gradients)
      : parent.fill;
  const stroke =
    collected.stroke !== undefined
      ? resolveSvgPaint(collected.stroke, gradients)
      : parent.stroke;
  const sw =
    collected['stroke-width'] !== undefined
      ? Math.max(0.4, parseSvgLengthPx(collected['stroke-width']) || parent.strokeWidth)
      : parent.strokeWidth;
  const dashArray =
    collected['stroke-dasharray'] !== undefined
      ? collected['stroke-dasharray']
      : parent.dashArray;
  const parseOpacityVal = (raw: string | undefined, fallback: number): number => {
    if (raw === undefined) return fallback;
    const n = parseFloat(raw);
    return Number.isNaN(n) ? fallback : Math.min(1, Math.max(0, n)) * fallback;
  };
  const op = parseOpacityVal(collected.opacity, parent.opacity);
  const fillOpacity = parseOpacityVal(collected['fill-opacity'], parent.fillOpacity);
  const strokeOpacity = parseOpacityVal(collected['stroke-opacity'], parent.strokeOpacity);
  const fontSize =
    collected['font-size'] !== undefined
      ? Math.max(4, parseSvgLengthPx(collected['font-size']) || parent.fontSize)
      : parent.fontSize;

  return {
    fill,
    stroke,
    strokeWidth: sw,
    dashArray: dashArray === 'none' ? '' : dashArray,
    opacity: op,
    fillOpacity,
    strokeOpacity,
    fontSize,
    fontWeight: collected['font-weight'] ?? parent.fontWeight,
    fontStyle: collected['font-style'] ?? parent.fontStyle,
    textAnchor: collected['text-anchor'] ?? parent.textAnchor,
    display: collected.display ?? parent.display,
    visibility: collected.visibility ?? parent.visibility,
  };
}

interface ParsedSubpath {
  pts: Array<{ x: number; y: number }>;
  closed: boolean;
}

function sampleSvgArc(
  x1: number,
  y1: number,
  rxIn: number,
  ryIn: number,
  phiDeg: number,
  largeArc: number,
  sweep: number,
  x2: number,
  y2: number
): Array<{ x: number; y: number }> {
  if (x1 === x2 && y1 === y2) return [];
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx < 1e-6 || ry < 1e-6) return [{ x: x2, y: y2 }];

  const phi = (phiDeg * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  const dx2 = (x1 - x2) / 2;
  const dy2 = (y1 - y2) / 2;
  const x1p = cosPhi * dx2 + sinPhi * dy2;
  const y1p = -sinPhi * dx2 + cosPhi * dy2;

  const rxSq = rx * rx;
  const rySq = ry * ry;
  const x1pSq = x1p * x1p;
  const y1pSq = y1p * y1p;
  const lambda = x1pSq / rxSq + y1pSq / rySq;
  if (lambda > 1) {
    const s = Math.sqrt(lambda);
    rx *= s;
    ry *= s;
  }

  const rx2 = rx * rx;
  const ry2 = ry * ry;
  const num = Math.max(0, rx2 * ry2 - rx2 * y1pSq - ry2 * x1pSq);
  const den = rx2 * y1pSq + ry2 * x1pSq;
  const coef = den > 1e-12 ? Math.sqrt(num / den) * (largeArc === sweep ? -1 : 1) : 0;
  const cxp = coef * ((rx * y1p) / ry);
  const cyp = coef * -((ry * x1p) / rx);

  const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) / 2;
  const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) / 2;

  const vecAngle = (ux: number, uy: number, vx: number, vy: number) => {
    const dot = ux * vx + uy * vy;
    const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    const ratio = len > 0 ? Math.max(-1, Math.min(1, dot / len)) : 1;
    const ang = Math.acos(ratio);
    return ux * vy - uy * vx < 0 ? -ang : ang;
  };

  const v1x = (x1p - cxp) / rx;
  const v1y = (y1p - cyp) / ry;
  const v2x = (-x1p - cxp) / rx;
  const v2y = (-y1p - cyp) / ry;
  const theta1 = vecAngle(1, 0, v1x, v1y);
  let dTheta = vecAngle(v1x, v1y, v2x, v2y);
  if (sweep === 0 && dTheta > 0) dTheta -= Math.PI * 2;
  if (sweep === 1 && dTheta < 0) dTheta += Math.PI * 2;

  const steps = Math.max(4, Math.min(16, Math.ceil((Math.abs(dTheta) / Math.PI) * 10)));
  const out: Array<{ x: number; y: number }> = [];
  for (let i = 1; i <= steps; i++) {
    const t = theta1 + (dTheta * i) / steps;
    const ct = Math.cos(t);
    const st = Math.sin(t);
    out.push({
      x: cx + cosPhi * rx * ct - sinPhi * ry * st,
      y: cy + sinPhi * rx * ct + cosPhi * ry * st,
    });
  }
  return out;
}

function parseSvgPathToSubpaths(d: string): ParsedSubpath[] {
  const tokens: string[] = [];
  const tokenRe = /([a-zA-Z])|(-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/g;
  let tm: RegExpExecArray | null;
  while ((tm = tokenRe.exec(d)) !== null) {
    tokens.push(tm[0]);
  }

  const readNumber = (idxRef: { i: number }): number | null => {
    if (idxRef.i >= tokens.length || /^[a-zA-Z]$/.test(tokens[idxRef.i])) return null;
    const v = parseFloat(tokens[idxRef.i]);
    idxRef.i += 1;
    return Number.isNaN(v) ? 0 : v;
  };

  // Handles glued SVG arc flags like "01" -> flag 0, flag 1
  const readArcFlag = (idxRef: { i: number }): number | null => {
    if (idxRef.i >= tokens.length || /^[a-zA-Z]$/.test(tokens[idxRef.i])) return null;
    const raw = tokens[idxRef.i];
    if (raw.length > 1 && (raw[0] === '0' || raw[0] === '1')) {
      tokens[idxRef.i] = raw.slice(1);
      return Number(raw[0]);
    }
    idxRef.i += 1;
    return Number(raw) ? 1 : 0;
  };

  const subpaths: ParsedSubpath[] = [];
  let current: ParsedSubpath | null = null;
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let lastCmd = '';
  let lastCtrlX = 0;
  let lastCtrlY = 0;

  const startSubpath = (x: number, y: number) => {
    if (current && current.pts.length >= 2) {
      subpaths.push(current);
    }
    current = { pts: [{ x, y }], closed: false };
    cx = x;
    cy = y;
    sx = x;
    sy = y;
  };

  const pushPt = (x: number, y: number) => {
    if (!current) startSubpath(cx, cy);
    current!.pts.push({ x, y });
    cx = x;
    cy = y;
  };

  const ref = { i: 0 };
  while (ref.i < tokens.length) {
    let cmd = tokens[ref.i];
    if (/^[a-zA-Z]$/.test(cmd)) {
      ref.i += 1;
    } else {
      cmd = lastCmd === 'M' ? 'L' : lastCmd === 'm' ? 'l' : lastCmd;
      if (!cmd) break;
    }

    const isRel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();

    if (C === 'Z') {
      const active = current as ParsedSubpath | null;
      if (active) {
        active.closed = true;
        subpaths.push(active);
        current = null;
      }
      cx = sx;
      cy = sy;
      lastCmd = cmd;
      continue;
    }

    if (C === 'M') {
      const x = readNumber(ref);
      const y = readNumber(ref);
      if (x === null || y === null) break;
      startSubpath(isRel ? cx + x : x, isRel ? cy + y : y);
      lastCmd = cmd;
      while (ref.i < tokens.length && !/^[a-zA-Z]$/.test(tokens[ref.i])) {
        const lx = readNumber(ref);
        const ly = readNumber(ref);
        if (lx === null || ly === null) break;
        pushPt(isRel ? cx + lx : lx, isRel ? cy + ly : ly);
        lastCmd = isRel ? 'l' : 'L';
      }
      continue;
    }

    if (C === 'L') {
      while (ref.i < tokens.length && !/^[a-zA-Z]$/.test(tokens[ref.i])) {
        const x = readNumber(ref);
        const y = readNumber(ref);
        if (x === null || y === null) break;
        pushPt(isRel ? cx + x : x, isRel ? cy + y : y);
      }
      lastCmd = cmd;
      continue;
    }

    if (C === 'H') {
      while (ref.i < tokens.length && !/^[a-zA-Z]$/.test(tokens[ref.i])) {
        const x = readNumber(ref);
        if (x === null) break;
        pushPt(isRel ? cx + x : x, cy);
      }
      lastCmd = cmd;
      continue;
    }

    if (C === 'V') {
      while (ref.i < tokens.length && !/^[a-zA-Z]$/.test(tokens[ref.i])) {
        const y = readNumber(ref);
        if (y === null) break;
        pushPt(cx, isRel ? cy + y : y);
      }
      lastCmd = cmd;
      continue;
    }

    if (C === 'C') {
      while (ref.i < tokens.length && !/^[a-zA-Z]$/.test(tokens[ref.i])) {
        const x1 = readNumber(ref);
        const y1 = readNumber(ref);
        const x2 = readNumber(ref);
        const y2 = readNumber(ref);
        const x = readNumber(ref);
        const y = readNumber(ref);
        if (x1 === null || y1 === null || x2 === null || y2 === null || x === null || y === null) {
          break;
        }
        const ax1 = isRel ? cx + x1 : x1;
        const ay1 = isRel ? cy + y1 : y1;
        const ax2 = isRel ? cx + x2 : x2;
        const ay2 = isRel ? cy + y2 : y2;
        const ax = isRel ? cx + x : x;
        const ay = isRel ? cy + y : y;
        const x0 = cx;
        const y0 = cy;
        const steps = 6;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const mt = 1 - t;
          pushPt(
            mt * mt * mt * x0 + 3 * mt * mt * t * ax1 + 3 * mt * t * t * ax2 + t * t * t * ax,
            mt * mt * mt * y0 + 3 * mt * mt * t * ay1 + 3 * mt * t * t * ay2 + t * t * t * ay
          );
        }
        lastCtrlX = ax2;
        lastCtrlY = ay2;
      }
      lastCmd = cmd;
      continue;
    }

    if (C === 'S') {
      while (ref.i < tokens.length && !/^[a-zA-Z]$/.test(tokens[ref.i])) {
        const x2 = readNumber(ref);
        const y2 = readNumber(ref);
        const x = readNumber(ref);
        const y = readNumber(ref);
        if (x2 === null || y2 === null || x === null || y === null) break;
        const prevUpper = lastCmd.toUpperCase();
        const ax1 =
          prevUpper === 'C' || prevUpper === 'S' ? 2 * cx - lastCtrlX : cx;
        const ay1 =
          prevUpper === 'C' || prevUpper === 'S' ? 2 * cy - lastCtrlY : cy;
        const ax2 = isRel ? cx + x2 : x2;
        const ay2 = isRel ? cy + y2 : y2;
        const ax = isRel ? cx + x : x;
        const ay = isRel ? cy + y : y;
        const x0 = cx;
        const y0 = cy;
        const steps = 6;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const mt = 1 - t;
          pushPt(
            mt * mt * mt * x0 + 3 * mt * mt * t * ax1 + 3 * mt * t * t * ax2 + t * t * t * ax,
            mt * mt * mt * y0 + 3 * mt * mt * t * ay1 + 3 * mt * t * t * ay2 + t * t * t * ay
          );
        }
        lastCtrlX = ax2;
        lastCtrlY = ay2;
        lastCmd = cmd;
      }
      lastCmd = cmd;
      continue;
    }

    if (C === 'Q') {
      while (ref.i < tokens.length && !/^[a-zA-Z]$/.test(tokens[ref.i])) {
        const x1 = readNumber(ref);
        const y1 = readNumber(ref);
        const x = readNumber(ref);
        const y = readNumber(ref);
        if (x1 === null || y1 === null || x === null || y === null) break;
        const ax1 = isRel ? cx + x1 : x1;
        const ay1 = isRel ? cy + y1 : y1;
        const ax = isRel ? cx + x : x;
        const ay = isRel ? cy + y : y;
        const x0 = cx;
        const y0 = cy;
        const steps = 5;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const mt = 1 - t;
          pushPt(
            mt * mt * x0 + 2 * mt * t * ax1 + t * t * ax,
            mt * mt * y0 + 2 * mt * t * ay1 + t * t * ay
          );
        }
        lastCtrlX = ax1;
        lastCtrlY = ay1;
      }
      lastCmd = cmd;
      continue;
    }

    if (C === 'T') {
      while (ref.i < tokens.length && !/^[a-zA-Z]$/.test(tokens[ref.i])) {
        const x = readNumber(ref);
        const y = readNumber(ref);
        if (x === null || y === null) break;
        const prevUpper = lastCmd.toUpperCase();
        const ax1 =
          prevUpper === 'Q' || prevUpper === 'T' ? 2 * cx - lastCtrlX : cx;
        const ay1 =
          prevUpper === 'Q' || prevUpper === 'T' ? 2 * cy - lastCtrlY : cy;
        const ax = isRel ? cx + x : x;
        const ay = isRel ? cy + y : y;
        const x0 = cx;
        const y0 = cy;
        const steps = 5;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const mt = 1 - t;
          pushPt(
            mt * mt * x0 + 2 * mt * t * ax1 + t * t * ax,
            mt * mt * y0 + 2 * mt * t * ay1 + t * t * ay
          );
        }
        lastCtrlX = ax1;
        lastCtrlY = ay1;
        lastCmd = cmd;
      }
      lastCmd = cmd;
      continue;
    }

    if (C === 'A') {
      while (ref.i < tokens.length && !/^[a-zA-Z]$/.test(tokens[ref.i])) {
        const rx = readNumber(ref);
        const ry = readNumber(ref);
        const rot = readNumber(ref);
        const largeArc = readArcFlag(ref);
        const sweep = readArcFlag(ref);
        const x = readNumber(ref);
        const y = readNumber(ref);
        if (
          rx === null ||
          ry === null ||
          rot === null ||
          largeArc === null ||
          sweep === null ||
          x === null ||
          y === null
        ) {
          break;
        }
        const ax = isRel ? cx + x : x;
        const ay = isRel ? cy + y : y;
        const arcPts = sampleSvgArc(cx, cy, rx, ry, rot, largeArc, sweep, ax, ay);
        arcPts.forEach((p) => pushPt(p.x, p.y));
      }
      lastCmd = cmd;
      continue;
    }

    lastCmd = cmd;
  }

  if (current && (current as ParsedSubpath).pts.length >= 2) {
    subpaths.push(current);
  }
  return subpaths;
}

/**
 * Parses an SVG string into an editable RouteMap Maker MapPage.
 * - If exported by RouteMap Maker, restores 100% of fields, layers, houses, symbols, text, lines, and shapes losslessly.
 * - If from an external SVG editor (ConceptDraw, Inkscape, Illustrator, CorelDRAW, diagrams.net),
 *   parses <path>, <g transform>, CSS <style>/inline styles, gradients, <use>/<symbol>, and <text>/<tspan>.
 */
export function importSvgToPage(
  svgText: string,
  fallbackName = 'Imported SVG'
): { page: MapPage; exact: boolean } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, 'image/svg+xml');
  const parseErr = doc.querySelector('parsererror');
  if (parseErr) {
    throw new Error('Invalid SVG XML file');
  }

  // 1. Check lossless RouteMap Maker embedded metadata
  const meta = doc.querySelector(`metadata#${METADATA_ID}`);
  if (meta && meta.textContent) {
    try {
      const parsed = JSON.parse(meta.textContent) as MapPage;
      const validTypes = new Set(['text', 'house', 'symbol', 'line', 'shape']);
      if (parsed && Array.isArray(parsed.objects) && parsed.fields && parsed.houseSettings) {
        const safeObjects = parsed.objects.filter((item) => {
          if (!item || typeof item !== 'object') return false;
          const o = item as unknown as Record<string, unknown>;
          return (
            typeof o.id === 'string' &&
            typeof o.type === 'string' &&
            validTypes.has(o.type) &&
            typeof o.x === 'number' &&
            Number.isFinite(o.x) &&
            typeof o.y === 'number' &&
            Number.isFinite(o.y)
          );
        });
        return {
          page: {
            ...parsed,
            id: generateId('page'),
            name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : fallbackName,
            layerOrder: parsed.layerOrder || [...DEFAULT_LAYER_ORDER],
            objects: safeObjects,
          },
          exact: true,
        };
      }
    } catch {
      // Fallback to generic external SVG parsing below
    }
  }

  // 2. External SVG import (ConceptDraw, Illustrator, CorelDRAW, Inkscape, etc.)
  const svgEl = doc.querySelector('svg');
  if (!svgEl) {
    throw new Error('No <svg> root element found');
  }

  let vbX = 0;
  let vbY = 0;
  let vbW = PAGE_WIDTH;
  let vbH = PAGE_HEIGHT;
  const vb = svgEl.getAttribute('viewBox');
  if (vb) {
    const parts = vb.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts.every((n) => !Number.isNaN(n)) && parts[2] > 0 && parts[3] > 0) {
      [vbX, vbY, vbW, vbH] = parts;
    }
  } else {
    const wAttr = parseSvgLengthPx(svgEl.getAttribute('width'));
    const hAttr = parseSvgLengthPx(svgEl.getAttribute('height'));
    if (wAttr > 0 && hAttr > 0) {
      vbW = wAttr;
      vbH = hAttr;
    }
  }

  // Scale external SVG neatly into main drawing area
  const targetW = 940;
  const targetH = 720;
  const fitScale = Math.min(targetW / vbW, targetH / vbH);
  const offsetX = DRAW_AREA.x + 20 + (targetW - vbW * fitScale) / 2 - vbX * fitScale;
  const offsetY = DRAW_AREA.y + 20 + (targetH - vbH * fitScale) / 2 - vbY * fitScale;
  const rootMatrix: AffineMatrix = [fitScale, 0, 0, fitScale, offsetX, offsetY];

  const cssRules = parseCssRules(svgEl);
  const gradients = buildGradientFillMap(svgEl);
  const idMap = new Map<string, Element>();
  svgEl.querySelectorAll('[id]').forEach((node) => {
    const id = node.getAttribute('id');
    if (id) idMap.set(id, node);
  });

  const baseStyle: InheritedSvgStyle = {
    fill: '#000000',
    stroke: 'none',
    strokeWidth: 1,
    dashArray: '',
    opacity: 1,
    fillOpacity: 1,
    strokeOpacity: 1,
    fontSize: 12,
    fontWeight: 'normal',
    fontStyle: 'normal',
    textAnchor: 'start',
    display: 'inline',
    visibility: 'visible',
  };

  const objects: MapObject[] = [];
  const SKIP_TAGS = new Set([
    'defs',
    'metadata',
    'style',
    'title',
    'desc',
    'marker',
    'clippath',
    'mask',
    'pattern',
    'filter',
    'lineargradient',
    'radialgradient',
    'symbol',
    'script',
    'foreignobject',
    'iframe',
    'object',
    'embed',
    'audio',
    'video',
    'image',
    'animate',
    'set',
  ]);

  const toCanvasPt = (m: AffineMatrix, x: number, y: number) => {
    const p = applyMatrixPt(m, x, y);
    return {
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
    };
  };

  const simplifyAndFlattenPts = (
    rawPts: Array<{ x: number; y: number }>,
    m: AffineMatrix,
    closed: boolean
  ): { x0: number; y0: number; rel: number[] } | null => {
    const pts: Array<{ x: number; y: number }> = [];
    for (const rp of rawPts) {
      const tp = toCanvasPt(m, rp.x, rp.y);
      const prev = pts[pts.length - 1];
      if (!prev || Math.hypot(tp.x - prev.x, tp.y - prev.y) >= 0.35) {
        pts.push(tp);
      }
    }
    if (closed && pts.length >= 3) {
      const first = pts[0];
      const last = pts[pts.length - 1];
      if (Math.hypot(first.x - last.x, first.y - last.y) < 0.35) {
        pts.pop();
      }
    }
    if (pts.length < 2) return null;
    const x0 = pts[0].x;
    const y0 = pts[0].y;
    const rel: number[] = [];
    for (const p of pts) {
      rel.push(Math.round((p.x - x0) * 10) / 10, Math.round((p.y - y0) * 10) / 10);
    }
    return { x0, y0, rel };
  };

  const pushPolylineOrPolygon = (
    rawPts: Array<{ x: number; y: number }>,
    m: AffineMatrix,
    closed: boolean,
    style: InheritedSvgStyle,
    hasArrowEnd: boolean
  ) => {
    const hasFill = style.fill !== 'none' && style.fillOpacity > 0.01;
    const hasStroke = style.stroke !== 'none' && style.strokeOpacity > 0.01;
    if (!hasFill && !hasStroke) return;

    const flat = simplifyAndFlattenPts(rawPts, m, closed);
    if (!flat) return;

    const mScale = matrixAvgScale(m);
    const sw = Math.max(0.75, Math.round(style.strokeWidth * mScale * 10) / 10);
    const finalOpacity = Math.min(1, Math.max(0.05, style.opacity));

    if ((closed || (hasFill && rawPts.length >= 3)) && hasFill) {
      objects.push({
        id: generateId('shape'),
        type: 'shape',
        shapeKind: 'polygon',
        x: flat.x0,
        y: flat.y0,
        width: 100,
        height: 100,
        points: flat.rel,
        fill: style.fill,
        stroke: hasStroke ? style.stroke : 'transparent',
        strokeWidth: hasStroke ? sw : 0,
        closed: true,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity: Math.min(1, Math.max(0.05, finalOpacity * style.fillOpacity)),
        visible: true,
        locked: false,
      });
      return;
    }

    if (closed && !hasFill && hasStroke && flat.rel.length >= 6) {
      objects.push({
        id: generateId('shape'),
        type: 'shape',
        shapeKind: 'polygon',
        x: flat.x0,
        y: flat.y0,
        width: 100,
        height: 100,
        points: flat.rel,
        fill: 'transparent',
        stroke: style.stroke,
        strokeWidth: sw,
        closed: true,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity: Math.min(1, Math.max(0.05, finalOpacity * style.strokeOpacity)),
        visible: true,
        locked: false,
      });
      return;
    }

    if (hasStroke) {
      const hasDash = Boolean(style.dashArray);
      objects.push({
        id: generateId('line'),
        type: 'line',
        lineKind: hasArrowEnd ? 'arrow_line' : hasDash ? 'area_boundary' : 'arrow_line',
        x: flat.x0,
        y: flat.y0,
        points: flat.rel,
        stroke: style.stroke,
        strokeWidth: sw,
        lineStyle: hasDash ? 'dashed' : 'solid',
        tension: 0,
        arrowStart: false,
        arrowEnd: hasArrowEnd,
        closed: false,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity: Math.min(1, Math.max(0.05, finalOpacity * style.strokeOpacity)),
        visible: true,
        locked: false,
      });
    }
  };

  const visitElement = (
    el: Element,
    parentMatrix: AffineMatrix,
    parentStyle: InheritedSvgStyle,
    depth: number,
    allowDefsTarget = false
  ) => {
    if (depth > 32 || objects.length > 8500) return;
    const tag = el.tagName.toLowerCase();
    if (!allowDefsTarget && SKIP_TAGS.has(tag)) return;

    const style = resolveElementStyle(el, parentStyle, cssRules, gradients);
    if (style.display === 'none' || style.visibility === 'hidden') return;

    const localMat = parseSvgTransform(el.getAttribute('transform'));
    const m = mulMatrix(parentMatrix, localMat);
    const mScale = matrixAvgScale(m);

    if (tag === 'svg' || tag === 'g' || tag === 'a' || tag === 'symbol') {
      let childMatrix = m;
      if (tag === 'symbol') {
        const symVb = el.getAttribute('viewBox');
        if (symVb) {
          const parts = symVb.trim().split(/[\s,]+/).map(Number);
          if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
            childMatrix = mulMatrix(childMatrix, [1, 0, 0, 1, -parts[0], -parts[1]]);
          }
        }
      }
      Array.from(el.children).forEach((child) =>
        visitElement(child, childMatrix, style, depth + 1, false)
      );
      return;
    }

    if (tag === 'use') {
      const href =
        el.getAttribute('href') ||
        el.getAttribute('xlink:href') ||
        el.getAttributeNS('http://www.w3.org/1999/xlink', 'href') ||
        '';
      const targetId = href.replace(/^#/, '').trim();
      const target = targetId ? idMap.get(targetId) : undefined;
      if (target) {
        const ux = parseSvgLengthPx(el.getAttribute('x'));
        const uy = parseSvgLengthPx(el.getAttribute('y'));
        let useMat = mulMatrix(m, [1, 0, 0, 1, ux, uy]);
        const targetVb = target.getAttribute('viewBox');
        const uw = parseSvgLengthPx(el.getAttribute('width'));
        const uh = parseSvgLengthPx(el.getAttribute('height'));
        if (targetVb && uw > 0 && uh > 0) {
          const p = targetVb.trim().split(/[\s,]+/).map(Number);
          if (p.length === 4 && p[2] > 0 && p[3] > 0) {
            useMat = mulMatrix(useMat, [uw / p[2], 0, 0, uh / p[3], 0, 0]);
          }
        }
        visitElement(target, useMat, style, depth + 1, true);
      }
      return;
    }

    const hasFill = style.fill !== 'none' && style.fillOpacity > 0.01;
    const hasStroke = style.stroke !== 'none' && style.strokeOpacity > 0.01;
    const sw = Math.max(0.75, Math.round(style.strokeWidth * mScale * 10) / 10);
    const hasArrowEnd = Boolean(el.getAttribute('marker-end'));
    const isAxisAligned = Math.abs(m[1]) < 1e-4 && Math.abs(m[2]) < 1e-4 && m[0] > 0 && m[3] > 0;

    if (tag === 'rect') {
      const x = parseSvgLengthPx(el.getAttribute('x'));
      const y = parseSvgLengthPx(el.getAttribute('y'));
      const w = parseSvgLengthPx(el.getAttribute('width'));
      const h = parseSvgLengthPx(el.getAttribute('height'));
      if (w <= 0 || h <= 0) return;
      if (!hasFill && !hasStroke) return;

      if (isAxisAligned) {
        const tl = toCanvasPt(m, x, y);
        const rw = Math.round(w * m[0] * 10) / 10;
        const rh = Math.round(h * m[3] * 10) / 10;
        if (rw < 1.5 && rh < 1.5) return;
        objects.push({
          id: generateId('shape'),
          type: 'shape',
          shapeKind: 'rectangle',
          x: tl.x,
          y: tl.y,
          width: rw,
          height: rh,
          fill: hasFill ? style.fill : 'transparent',
          stroke: hasStroke ? style.stroke : 'transparent',
          strokeWidth: hasStroke ? sw : 0,
          closed: true,
          rotation: 0,
          scaleX: 1,
          scaleY: 1,
          opacity: Math.min(1, Math.max(0.05, style.opacity * (hasFill ? style.fillOpacity : style.strokeOpacity))),
          visible: true,
          locked: false,
        });
      } else {
        pushPolylineOrPolygon(
          [
            { x, y },
            { x: x + w, y },
            { x: x + w, y: y + h },
            { x, y: y + h },
          ],
          m,
          true,
          style,
          false
        );
      }
      return;
    }

    if (tag === 'circle') {
      const cx = parseSvgLengthPx(el.getAttribute('cx'));
      const cy = parseSvgLengthPx(el.getAttribute('cy'));
      const r = parseSvgLengthPx(el.getAttribute('r'));
      if (r <= 0 || (!hasFill && !hasStroke)) return;
      if (isAxisAligned && Math.abs(m[0] - m[3]) < 1e-3 && r * m[0] >= 8) {
        const center = toCanvasPt(m, cx, cy);
        const cr = Math.round(r * m[0] * 10) / 10;
        objects.push({
          id: generateId('shape'),
          type: 'shape',
          shapeKind: 'circle',
          x: Math.round((center.x - cr) * 10) / 10,
          y: Math.round((center.y - cr) * 10) / 10,
          width: cr * 2,
          height: cr * 2,
          fill: hasFill ? style.fill : 'transparent',
          stroke: hasStroke ? style.stroke : 'transparent',
          strokeWidth: hasStroke ? sw : 0,
          closed: true,
          rotation: 0,
          scaleX: 1,
          scaleY: 1,
          opacity: Math.min(1, Math.max(0.05, style.opacity * (hasFill ? style.fillOpacity : style.strokeOpacity))),
          visible: true,
          locked: false,
        });
      } else {
        const pts: Array<{ x: number; y: number }> = [];
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2;
          pts.push({ x: cx + r * Math.cos(ang), y: cy + r * Math.sin(ang) });
        }
        pushPolylineOrPolygon(pts, m, true, style, false);
      }
      return;
    }

    if (tag === 'ellipse') {
      const cx = parseSvgLengthPx(el.getAttribute('cx'));
      const cy = parseSvgLengthPx(el.getAttribute('cy'));
      const rx = parseSvgLengthPx(el.getAttribute('rx'));
      const ry = parseSvgLengthPx(el.getAttribute('ry'));
      if (rx <= 0 || ry <= 0 || (!hasFill && !hasStroke)) return;
      if (isAxisAligned && rx * m[0] >= 4 && ry * m[3] >= 4) {
        const center = toCanvasPt(m, cx, cy);
        const erx = Math.round(rx * m[0] * 10) / 10;
        const ery = Math.round(ry * m[3] * 10) / 10;
        objects.push({
          id: generateId('shape'),
          type: 'shape',
          shapeKind: 'ellipse',
          x: Math.round((center.x - erx) * 10) / 10,
          y: Math.round((center.y - ery) * 10) / 10,
          width: erx * 2,
          height: ery * 2,
          fill: hasFill ? style.fill : 'transparent',
          stroke: hasStroke ? style.stroke : 'transparent',
          strokeWidth: hasStroke ? sw : 0,
          closed: true,
          rotation: 0,
          scaleX: 1,
          scaleY: 1,
          opacity: Math.min(1, Math.max(0.05, style.opacity * (hasFill ? style.fillOpacity : style.strokeOpacity))),
          visible: true,
          locked: false,
        });
      } else {
        const pts: Array<{ x: number; y: number }> = [];
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2;
          pts.push({ x: cx + rx * Math.cos(ang), y: cy + ry * Math.sin(ang) });
        }
        pushPolylineOrPolygon(pts, m, true, style, false);
      }
      return;
    }

    if (tag === 'line') {
      const x1 = parseSvgLengthPx(el.getAttribute('x1'));
      const y1 = parseSvgLengthPx(el.getAttribute('y1'));
      const x2 = parseSvgLengthPx(el.getAttribute('x2'));
      const y2 = parseSvgLengthPx(el.getAttribute('y2'));
      const lineStyle: InheritedSvgStyle =
        hasStroke ? style : { ...style, stroke: '#111827', strokeOpacity: 1 };
      pushPolylineOrPolygon(
        [
          { x: x1, y: y1 },
          { x: x2, y: y2 },
        ],
        m,
        false,
        { ...lineStyle, fill: 'none' },
        hasArrowEnd
      );
      return;
    }

    if (tag === 'polyline' || tag === 'polygon') {
      const raw = parsePointsList(el.getAttribute('points'));
      if (raw.length < 4) return;
      const pts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i + 1 < raw.length; i += 2) {
        pts.push({ x: raw[i], y: raw[i + 1] });
      }
      pushPolylineOrPolygon(pts, m, tag === 'polygon', style, hasArrowEnd);
      return;
    }

    if (tag === 'path') {
      const d = el.getAttribute('d');
      if (!d) return;
      const subpaths = parseSvgPathToSubpaths(d);
      subpaths.forEach((sp) => {
        pushPolylineOrPolygon(sp.pts, m, sp.closed, style, hasArrowEnd);
      });
      return;
    }

    if (tag === 'text') {
      const rawX = parseSvgLengthPx(el.getAttribute('x'));
      const rawY = parseSvgLengthPx(el.getAttribute('y'));
      const tspans = Array.from(el.children).filter(
        (c) => c.tagName.toLowerCase() === 'tspan'
      );

      let content = '';
      let textX = rawX;
      let textY = rawY;
      let effStyle = style;

      if (tspans.length > 1 && tspans.some((ts) => ts.hasAttribute('y') || ts.hasAttribute('dy'))) {
        content = tspans.map((ts) => (ts.textContent || '').trim()).filter(Boolean).join('\n');
        const firstTs = tspans[0];
        if (firstTs.hasAttribute('x')) textX = parseSvgLengthPx(firstTs.getAttribute('x'));
        if (firstTs.hasAttribute('y')) textY = parseSvgLengthPx(firstTs.getAttribute('y'));
        effStyle = resolveElementStyle(firstTs, style, cssRules, gradients);
      } else {
        content = (el.textContent || '').replace(/\s+/g, ' ').trim();
      }

      if (!content) return;
      const pos = toCanvasPt(m, textX, textY);
      const fs = Math.max(7, Math.min(72, Math.round(effStyle.fontSize * mScale)));
      const isUrdu = /[\u0600-\u06FF\u0750-\u077F]/.test(content);
      const align =
        effStyle.textAnchor === 'middle'
          ? 'center'
          : effStyle.textAnchor === 'end' || isUrdu
          ? 'right'
          : 'left';
      const boxWidth = Math.max(80, Math.round(content.length * fs * 0.65));
      let adjX = pos.x;
      if (align === 'center') adjX = pos.x - boxWidth / 2;
      else if (effStyle.textAnchor === 'end') adjX = pos.x - boxWidth;

      const isBold =
        effStyle.fontWeight === 'bold' ||
        effStyle.fontWeight === '700' ||
        parseInt(effStyle.fontWeight, 10) >= 600;
      const isItalic = effStyle.fontStyle === 'italic';
      const fontStyleVal =
        isBold && isItalic
          ? 'bold italic'
          : isBold
          ? 'bold'
          : isItalic
          ? 'italic'
          : 'normal';

      objects.push({
        id: generateId('text'),
        type: 'text',
        x: Math.round(adjX * 10) / 10,
        y: Math.round((pos.y - fs) * 10) / 10,
        text: content,
        fontSize: fs,
        fontFamily: isUrdu
          ? '"Noto Naskh Arabic", "Noto Sans Arabic", Tahoma, Arial, system-ui, sans-serif'
          : '"DM Sans", system-ui, -apple-system, sans-serif',
        fontStyle: fontStyleVal,
        fill: effStyle.fill === 'none' ? '#111827' : effStyle.fill,
        align,
        direction: isUrdu ? 'rtl' : 'ltr',
        width: boxWidth,
        backgroundColor: '#ffffff',
        showBackground: false,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity: Math.min(1, Math.max(0.05, effStyle.opacity * effStyle.fillOpacity)),
        visible: true,
        locked: false,
      });
    }
  };

  visitElement(svgEl, rootMatrix, baseStyle, 0, false);

  return {
    page: {
      id: generateId('page'),
      name: fallbackName,
      fields: { ...DEFAULT_TEMPLATE_FIELDS },
      houseSettings: {
        startNumber: 1,
        nextNumber: 1,
        size: 28,
        numberFontSize: 10,
        numberPosition: 'inside',
      },
      layerOrder: [...DEFAULT_LAYER_ORDER],
      objects,
    },
    exact: false,
  };
}

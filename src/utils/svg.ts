import {
  DEFAULT_LAYER_ORDER,
  LAYER_GROUP_META,
  getLayerGroupState,
  getObjectLayerGroup,
  getPageLayerOrder,
} from '../constants/layers';
import {
  DEFAULT_TEMPLATE_FIELDS,
  DEFAULT_TEMPLATE_OFFSETS,
  DRAW_AREA,
  HEADER_PANEL_SIZE,
  INFO_PANEL_SIZE,
  LEGEND_ITEMS,
  LEGEND_PANEL_SIZE,
  LINE_PRESETS,
  PAGE_HEIGHT,
  PAGE_MARGIN,
  PAGE_WIDTH,
  TEMPLATE_COLORS,
  getDashArray,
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
import { countHouses } from '../store/useEditorStore';
import { generateId } from './id';

const METADATA_ID = 'routemap-maker-data';

function escXml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function renderSymbolSvgBody(
  kind: SymbolKind,
  strokeColor?: string,
  fillColor?: string
): string {
  switch (kind) {
    case 'house_hold': {
      const s = strokeColor || '#b87344';
      const f = fillColor || '#fff8f1';
      return `
        <rect x="6" y="14" width="20" height="13.5" fill="${f}" stroke="${s}" stroke-width="1.8"/>
        <polyline points="3,15 16,4.5 29,15" fill="none" stroke="${s}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="13" y="19.5" width="6" height="8" fill="${f}" stroke="${s}" stroke-width="1.4"/>
        <rect x="8.2" y="17" width="3.2" height="3.2" fill="#fff" stroke="${s}" stroke-width="1.1"/>
        <rect x="20.6" y="17" width="3.2" height="3.2" fill="#fff" stroke="${s}" stroke-width="1.1"/>`;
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
        <rect x="3" y="3" width="26" height="26" rx="4" fill="#1d4ed8"/>
        <path d="M 7 10 L 10 10 L 12.2 19.5 L 22.2 19.5 L 24.2 13 L 11 13" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="13.5" cy="23.5" r="1.8" fill="#ffffff"/>
        <circle cx="21" cy="23.5" r="1.8" fill="#ffffff"/>`;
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
      return `
        <rect x="7" y="14" width="16" height="13" fill="#ffffff" stroke="#111827" stroke-width="1.8"/>
        <polyline points="4,15 15,6.8 26,15" fill="none" stroke="#111827" stroke-width="2" stroke-linejoin="round"/>
        <text x="15" y="24" text-anchor="middle" fill="#111827" font-size="11" font-weight="700" font-family="DM Sans, sans-serif">S</text>
        <line x1="25" y1="5.5" x2="25" y2="15" stroke="#111827" stroke-width="1.5"/>
        <path d="M 25 5.5 L 30.8 7.8 L 25 10.2 Z" fill="#16803c"/>`;
    case 'madarsa':
      return `
        <path d="M 12.2 11.5 C 12.2 8.2 14 6.5 16 5.5 C 18 6.5 19.8 8.2 19.8 11.5 Z" fill="#166534"/>
        <line x1="16" y1="2.5" x2="16" y2="5.8" stroke="#166534" stroke-width="1.6"/>
        <rect x="6.5" y="15" width="19" height="12.5" fill="#f0fdf4" stroke="#166534" stroke-width="1.8"/>
        <polyline points="4,16 16,7.5 28,16" fill="none" stroke="#166534" stroke-width="2" stroke-linejoin="round"/>
        <text x="16" y="24.5" text-anchor="middle" fill="#166534" font-size="10.5" font-weight="700" font-family="DM Sans, sans-serif">M</text>`;
    case 'health_house':
      return `
        <path d="M 19.5 3.8 A 4.8 4.8 0 1 0 19.5 11.4 A 3.9 3.9 0 1 1 19.5 3.8 Z" fill="#111827"/>
        <circle cx="19.6" cy="7.6" r="1.3" fill="#dc2626"/>
        <rect x="7" y="16" width="18" height="11" fill="#ffffff" stroke="#111827" stroke-width="1.8"/>
        <polyline points="4,17 16,9 28,17" fill="none" stroke="#111827" stroke-width="2" stroke-linejoin="round"/>
        <path d="M 13 27 L 13 21 L 19 21 L 19 27" fill="none" stroke="#111827" stroke-width="1.6"/>`;
    case 'health_facility':
      return `
        <rect x="4.5" y="10" width="23" height="17.5" rx="2" fill="#fef2f2" stroke="#1e3a8a" stroke-width="1.8"/>
        <rect x="9.5" y="4.5" width="13" height="6" rx="1" fill="#1e3a8a"/>
        <text x="16" y="9.2" text-anchor="middle" fill="#ffffff" font-size="4.8" font-weight="700" font-family="DM Sans, sans-serif">TSC</text>
        <line x1="16" y1="14" x2="16" y2="23" stroke="#dc2626" stroke-width="3" stroke-linecap="round"/>
        <line x1="11.5" y1="18.5" x2="20.5" y2="18.5" stroke="#dc2626" stroke-width="3" stroke-linecap="round"/>`;
    case 'mmp':
      return `
        <ellipse cx="16" cy="16" rx="15" ry="11" fill="#ffffff" stroke="#1d4ed8" stroke-width="1.6" stroke-dasharray="3 2"/>
        <path d="M 16 7 L 9.5 17.5 L 22.5 17.5 Z" fill="rgba(234,122,31,0.85)" stroke="#b87344" stroke-width="1"/>
        <text x="16" y="23" text-anchor="middle" fill="#1d3c78" font-size="7.2" font-weight="700" font-family="DM Sans, sans-serif">MMP</text>`;
    case 'brick_kiln':
      return `
        <circle cx="19" cy="4.5" r="2" fill="rgba(148,163,184,0.65)"/>
        <circle cx="22.5" cy="3" r="1.5" fill="rgba(148,163,184,0.5)"/>
        <path d="M 13.5 18.5 L 14.8 6.5 L 17.2 6.5 L 18.5 18.5 Z" fill="#9a3412" stroke="#7c2d12" stroke-width="1.2"/>
        <ellipse cx="16" cy="23" rx="12.5" ry="5.8" fill="#fde68a" stroke="#9a3412" stroke-width="1.8"/>
        <line x1="7" y1="22.5" x2="25" y2="22.5" stroke="#b45309" stroke-width="1.1"/>
        <line x1="10" y1="25.5" x2="22" y2="25.5" stroke="#b45309" stroke-width="1.1"/>`;
    case 'start_house':
      return `
        <circle cx="16" cy="16" r="13.5" fill="#1129c6"/>
        <line x1="8.5" y1="16" x2="21.5" y2="16" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
        <polyline points="16.5,10.5 22,16 16.5,21.5" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'end_house':
      return `
        <circle cx="16" cy="16" r="13" fill="#ffffff" stroke="#7f4ca5" stroke-width="2.5"/>
        <circle cx="16" cy="16" r="8" fill="#ffffff" stroke="#7f4ca5" stroke-width="2"/>
        <circle cx="16" cy="16" r="3" fill="#7f4ca5"/>`;
    case 'tree':
      return `
        <rect x="14.2" y="19" width="3.6" height="9.5" fill="#8b5a2b"/>
        <circle cx="16" cy="12.5" r="7.5" fill="rgba(74,222,128,0.65)" stroke="#16803c" stroke-width="1.6"/>
        <circle cx="11.2" cy="15.5" r="4.6" fill="rgba(74,222,128,0.65)" stroke="#16803c" stroke-width="1.4"/>
        <circle cx="20.8" cy="15.5" r="4.6" fill="rgba(74,222,128,0.65)" stroke="#16803c" stroke-width="1.4"/>`;
    case 'garden':
      return `
        <rect x="1.5" y="5" width="29" height="21" rx="6" fill="#dcfce7" stroke="#16a34a" stroke-width="1.6" stroke-dasharray="3 2"/>
        <circle cx="9.5" cy="15" r="4.2" fill="#4ade80" stroke="#15803d" stroke-width="1.2"/>
        <circle cx="16" cy="11.5" r="3.6" fill="#22c55e" stroke="#15803d" stroke-width="1.2"/>
        <circle cx="22.5" cy="15" r="4.2" fill="#4ade80" stroke="#15803d" stroke-width="1.2"/>
        <circle cx="16" cy="19.5" r="3.1" fill="#86efac" stroke="#15803d" stroke-width="1.1"/>`;
    case 'hill':
      return `
        <path d="M 1 25 L 10.5 9.5 L 17.5 19 L 23 11.5 L 31 25 Z" fill="rgba(245,207,166,0.9)" stroke="#b45309" stroke-width="1.7" stroke-linejoin="round"/>
        <polyline points="7.8,14.2 10.5,9.5 13.5,14" fill="none" stroke="#92400e" stroke-width="1.2" stroke-linecap="round"/>
        <polyline points="20.5,15 23,11.5 25.8,15.5" fill="none" stroke="#92400e" stroke-width="1.2" stroke-linecap="round"/>`;
    case 'watercourse':
      return `
        <path d="M 1 20 C 6 10 12 24 16 15 C 21 6 26 19 31 10" fill="none" stroke="#0284c7" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M 1 20 C 6 10 12 24 16 15 C 21 6 26 19 31 10" fill="none" stroke="#bae6fd" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="3 3"/>`;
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
  return `translate(${obj.x},${obj.y}) rotate(${obj.rotation || 0}) scale(${obj.scaleX || 1},${obj.scaleY || 1})`;
}

function renderObjectSvg(obj: MapObject, markerDefs: Map<string, string>): string {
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
    const bg = t.showBackground
      ? `<rect x="-4" y="-2" width="${t.width + 8}" height="${Math.max(1, lines.length) * lineH + 6}" rx="3" fill="${escXml(t.backgroundColor || '#ffffff')}" opacity="0.92"/>`
      : '';
    const tspans = lines
      .map(
        (ln, i) =>
          `<tspan x="${tx}" dy="${i === 0 ? t.fontSize : lineH}">${escXml(ln)}</tspan>`
      )
      .join('');
    return `<g id="${escXml(obj.id)}" transform="${tf}"${op}>${bg}<text font-family="${escXml(t.fontFamily)}" font-size="${t.fontSize}" font-weight="${weight}" font-style="${fstyle}" fill="${escXml(t.fill)}" text-anchor="${anchor}" direction="${isUrdu ? 'rtl' : 'ltr'}">${tspans}</text></g>`;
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
    else if (h.numberPosition === 'inside') numY = h.numberFontSize * 0.45;
    else if (h.numberPosition === 'right') {
      numX = half + 4;
      numY = h.numberFontSize * 0.35;
      anchor = 'start';
    }
    const badge = c.badge
      ? `<g transform="translate(${half - 3},${-half + 3})"><circle r="6.5" fill="${c.badge}"/><text y="3" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="8" font-weight="700" fill="#fff">${c.text}</text></g>`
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
    const label = s.label?.trim()
      ? `<text x="0" y="${s.size / 2 + (s.labelFontSize || 11) + 2}" text-anchor="middle" font-family="DM Sans, Noto Nastaliq Urdu, sans-serif" font-size="${s.labelFontSize || 11}" font-weight="700" fill="#111827">${escXml(s.label)}</text>`
      : '';
    return `<g id="${escXml(obj.id)}" transform="${tf}"${op}>
      <g transform="scale(${sc}) translate(-16,-16)">${renderSymbolSvgBody(s.symbolKind, s.color)}</g>
      ${label}
    </g>`;
  }

  if (obj.type === 'line') {
    const l = obj as LineObject;
    const dash = getDashArray(l.lineStyle, l.strokeWidth);
    const dashAttr = dash.length ? ` stroke-dasharray="${dash.join(' ')}"` : '';
    const pts: string[] = [];
    for (let i = 0; i < l.points.length; i += 2) {
      pts.push(`${l.points[i]},${l.points[i + 1]}`);
    }
    const ensureArrowMarker = (color: string) => {
      const key = `arrow-${color.replace('#', '')}`;
      if (!markerDefs.has(key)) {
        markerDefs.set(
          key,
          `<marker id="${key}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="${escXml(color)}"/></marker>`
        );
      }
      return key;
    };
    const mStart = l.arrowStart ? ` marker-start="url(#${ensureArrowMarker(l.stroke)})"` : '';
    const mEnd = l.arrowEnd ? ` marker-end="url(#${ensureArrowMarker(l.stroke)})"` : '';
    const tag = l.closed ? 'polygon' : 'polyline';
    return `<g id="${escXml(obj.id)}" transform="${tf}"${op}><${tag} points="${pts.join(' ')}" fill="none" stroke="${escXml(l.stroke)}" stroke-width="${l.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${dashAttr}${mStart}${mEnd}/></g>`;
  }

  if (obj.type === 'shape') {
    const sh = obj as ShapeObject;
    const fill = escXml(sh.fill || 'transparent');
    const stroke = escXml(sh.stroke || '#000000');
    if (sh.shapeKind === 'rectangle') {
      return `<g id="${escXml(obj.id)}" transform="${tf}"${op}><rect width="${sh.width}" height="${sh.height}" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="${sh.strokeWidth}"/></g>`;
    }
    if (sh.shapeKind === 'circle') {
      const r = Math.max(8, Math.min(sh.width, sh.height) / 2);
      return `<g id="${escXml(obj.id)}" transform="${tf}"${op}><circle cx="${r}" cy="${r}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sh.strokeWidth}"/></g>`;
    }
    if (sh.shapeKind === 'ellipse') {
      return `<g id="${escXml(obj.id)}" transform="${tf}"${op}><ellipse cx="${sh.width / 2}" cy="${sh.height / 2}" rx="${Math.max(4, sh.width / 2)}" ry="${Math.max(4, sh.height / 2)}" fill="${fill}" stroke="${stroke}" stroke-width="${sh.strokeWidth}"/></g>`;
    }
    if (sh.points && sh.points.length >= 4) {
      const pts: string[] = [];
      for (let i = 0; i < sh.points.length; i += 2) {
        pts.push(`${sh.points[i]},${sh.points[i + 1]}`);
      }
      const tag = sh.closed ? 'polygon' : 'polyline';
      return `<g id="${escXml(obj.id)}" transform="${tf}"${op}><${tag} points="${pts.join(' ')}" fill="${sh.closed ? fill : 'none'}" stroke="${stroke}" stroke-width="${sh.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    }
  }
  return '';
}

function renderTemplateSvg(page: MapPage): string {
  const infoPos = page.templateOffsets?.infoPanel || DEFAULT_TEMPLATE_OFFSETS.infoPanel;
  const compassPos = page.templateOffsets?.compass || DEFAULT_TEMPLATE_OFFSETS.compass;
  const legendPos = page.templateOffsets?.legend || DEFAULT_TEMPLATE_OFFSETS.legend;
  const headerPos = page.templateOffsets?.header || DEFAULT_TEMPLATE_OFFSETS.header;
  const housesText =
    page.fields.housesOverride.trim() !== ''
      ? page.fields.housesOverride
      : String(countHouses(page));

  const infoRows = [
    { label: page.fields.uc ? `U.C ${page.fields.uc}` : 'U.C:', value: '', isUc: true },
    { label: 'AIC', value: page.fields.aic },
    { label: 'Team No:', value: page.fields.teamNo },
    { label: 'Day No:', value: page.fields.dayNo },
    { label: 'Houses #:', value: housesText },
    { label: 'Sch:/M #:', value: page.fields.schM },
  ];

  const rowsMarkup = infoRows
    .map((r, i) => {
      const ry = 49 + i * 26;
      if (r.isUc) {
        return `<text x="8" y="${ry}" font-family="DM Sans, Noto Sans Arabic, sans-serif" font-size="12.5" fill="${page.fields.uc ? TEMPLATE_COLORS.titleBlue : '#475569'}">${escXml(r.label)}</text>`;
      }
      return `<text x="8" y="${ry}" font-family="DM Sans, sans-serif" font-size="12.5" fill="#111827">${escXml(r.label)}</text>
      <text x="78" y="${ry}" font-family="DM Sans, IBM Plex Mono, sans-serif" font-size="12.5" font-weight="700" fill="${TEMPLATE_COLORS.titleBlue}">${escXml(r.value)}</text>`;
    })
    .join('\n');

  const legendMarkup = LEGEND_ITEMS.map((item, idx) => {
    const cy = 19 + idx * 23.8;
    let icon = '';
    if (item.kind === 'line' && item.lineKind) {
      const p = LINE_PRESETS[item.lineKind];
      const dash = p.dash.length ? ` stroke-dasharray="${p.dash.join(' ')}"` : '';
      icon = `<line x1="10" y1="${cy}" x2="${p.arrowEnd ? 49 : 56}" y2="${cy}" stroke="${p.stroke}" stroke-width="${Math.min(7, p.strokeWidth)}" stroke-linecap="round"${dash}/>`;
      if (p.arrowEnd) {
        icon += `<path d="M 47 ${cy - 4} L 56 ${cy} L 47 ${cy + 4} Z" fill="${p.stroke}"/>`;
      }
    } else if (item.kind === 'symbol' && item.symbolKind) {
      icon = `<g transform="translate(32,${cy}) scale(${22 / 32}) translate(-16,-16)">${renderSymbolSvgBody(item.symbolKind)}</g>`;
    }
    return `${icon}<text x="64" y="${cy + 4}" font-family="DM Sans, sans-serif" font-size="11.5" font-weight="700" fill="#111827">${escXml(item.label)}</text>`;
  }).join('\n');

  return `<g id="master-template">
    <rect x="0" y="0" width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" fill="#ffffff"/>
    <rect x="${PAGE_MARGIN}" y="${PAGE_MARGIN}" width="${PAGE_WIDTH - PAGE_MARGIN * 2}" height="${PAGE_HEIGHT - PAGE_MARGIN * 2}" fill="none" stroke="${TEMPLATE_COLORS.outerBorder}" stroke-width="2"/>
    <g transform="translate(${infoPos.x},${infoPos.y})">
      <rect width="${INFO_PANEL_SIZE.width}" height="${INFO_PANEL_SIZE.height}" fill="#ffffff" stroke="${TEMPLATE_COLORS.panelBorder}" stroke-width="1.8"/>
      <text x="${INFO_PANEL_SIZE.width / 2}" y="22" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="13.5" font-weight="700" fill="${TEMPLATE_COLORS.titleBlue}">Polio Team Route Map</text>
      <line x1="0" y1="30" x2="${INFO_PANEL_SIZE.width}" y2="30" stroke="${TEMPLATE_COLORS.panelBorder}" stroke-width="0.8" opacity="0.3"/>
      ${rowsMarkup}
    </g>
    <g transform="translate(${compassPos.x},${compassPos.y})">
      <text x="0" y="-44" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="16" font-weight="700" fill="#111827">N</text>
      <text x="0" y="56" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="16" font-weight="700" fill="#111827">S</text>
      <text x="51" y="6" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="16" font-weight="700" fill="#111827">E</text>
      <text x="-53" y="6" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="16" font-weight="700" fill="#111827">W</text>
      <line x1="0" y1="-34" x2="0" y2="34" stroke="#111827" stroke-width="1.6"/>
      <line x1="-34" y1="0" x2="34" y2="0" stroke="#111827" stroke-width="1.6"/>
      <path d="M 0 -38 L -3.5 -30 L 3.5 -30 Z" fill="#111827"/>
      <path d="M 0 38 L -3.5 30 L 3.5 30 Z" fill="#111827"/>
      <path d="M 38 0 L 30 -3.5 L 30 3.5 Z" fill="#111827"/>
      <path d="M -38 0 L -30 -3.5 L -30 3.5 Z" fill="#111827"/>
      <circle cx="0" cy="0" r="16" fill="#f3f4f6" stroke="#c8237e" stroke-width="1.2"/>
      <circle cx="0" cy="0" r="13" fill="none" stroke="#111827" stroke-width="1"/>
      <path d="M 0 -13 L 3.6 -3.6 L 13 0 L 3.6 3.6 L 0 13 L -3.6 3.6 L -13 0 L -3.6 -3.6 Z" fill="#d1d5db" stroke="#111827" stroke-width="1.2"/>
    </g>
    <g transform="translate(${legendPos.x},${legendPos.y})">
      <rect width="${LEGEND_PANEL_SIZE.width}" height="${LEGEND_PANEL_SIZE.height}" fill="#ffffff" stroke="${TEMPLATE_COLORS.panelBorder}" stroke-width="1.8"/>
      ${legendMarkup}
    </g>
    <g transform="translate(${headerPos.x},${headerPos.y})">
      <text x="4" y="25" font-family="DM Sans, sans-serif" font-size="15" font-weight="700" fill="#111827">Village</text>
      <text x="64" y="25" font-family="DM Sans, Noto Nastaliq Urdu, sans-serif" font-size="15" font-weight="700" fill="${TEMPLATE_COLORS.titleBlue}">${escXml(page.fields.villageName)}</text>
      <g transform="translate(308,0)">
        <text x="0" y="25" font-family="DM Sans, sans-serif" font-size="14" font-weight="700" fill="#111827">1st House</text>
        <g transform="translate(88,20) scale(${28 / 32}) translate(-16,-16)">${renderSymbolSvgBody('start_house')}</g>
        <path d="M 106 7 L 282 7 L 302 20 L 282 33 L 106 33 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
        <text x="112" y="24" font-family="DM Sans, Noto Sans Arabic, sans-serif" font-size="12.5" font-weight="700" fill="#1129c6">${escXml(page.fields.firstHouseLabel)}</text>
      </g>
      <g transform="translate(626,0)">
        <text x="0" y="25" font-family="DM Sans, sans-serif" font-size="13.5" font-weight="700" fill="#111827">End House/CVS</text>
        <circle cx="122" cy="20" r="13" fill="#ffffff" stroke="${TEMPLATE_COLORS.endRed}" stroke-width="3"/>
        <text x="122" y="25" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="15" font-weight="700" fill="#111827">U</text>
        <rect x="140" y="7" width="130" height="26" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
        <text x="145" y="24" font-family="DM Sans, Noto Sans Arabic, sans-serif" font-size="12" font-weight="700" fill="#dc1e1e">${escXml(page.fields.endHouseLabel)}</text>
        <g transform="translate(290,20) scale(${30 / 32}) translate(-16,-16)">${renderSymbolSvgBody('cvs')}</g>
      </g>
      ${(() => {
        const dir = page.fields.direction || 'N';
        const rot = dir === 'E' ? 90 : dir === 'S' ? 180 : dir === 'W' ? 270 : 0;
        const lx = dir === 'E' ? -3 : dir === 'W' ? 3 : 0;
        const ly = dir === 'N' ? 8 : dir === 'S' ? 0 : 4;
        return `<g transform="translate(956,20)">
          <circle cx="0" cy="0" r="17" fill="#24457c" stroke="${TEMPLATE_COLORS.panelBorder}" stroke-width="1.2"/>
          <circle cx="0" cy="0" r="14.5" fill="none" stroke="#93c5fd" stroke-width="0.75" opacity="0.45"/>
          <g transform="rotate(${rot})">
            <path d="M 0 -14 L -4.2 -8.2 L 4.2 -8.2 Z" fill="#ffffff"/>
          </g>
          <text x="${lx}" y="${ly}" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="12" font-weight="700" fill="#ffffff">${dir}</text>
        </g>`;
      })()}
    </g>
  </g>`;
}

/**
 * Exports a RouteMap Maker page as a 100% pure-vector A4 Landscape SVG
 * with embedded lossless JSON metadata for perfect round-trip re-import.
 */
export function exportPageToSvg(page: MapPage): string {
  const markerDefs = new Map<string, string>();
  const order = getPageLayerOrder(page);

  const layerGroupsMarkup = order
    .map((groupId: LayerGroupId) => {
      const gState = getLayerGroupState(page, groupId);
      const label = LAYER_GROUP_META[groupId].label;
      const items = page.objects.filter((o) => getObjectLayerGroup(o) === groupId);
      const children = gState.visible
        ? items.map((o) => renderObjectSvg(o, markerDefs)).join('\n')
        : '';
      return `<g id="layer-${groupId}" data-layer="${groupId}" data-label="${escXml(label)}"${gState.visible ? '' : ' style="display:none"'}>\n${children}\n</g>`;
    })
    .join('\n');

  const safeJson = JSON.stringify(page).replace(/\]\]>/g, ']]]]><![CDATA[>');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" version="1.1" width="297mm" height="210mm" viewBox="0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}">
  <title>${escXml(page.fields.villageName || page.name)} — RouteMap Maker</title>
  <metadata id="${METADATA_ID}"><![CDATA[${safeJson}]]></metadata>
  <defs>
    <clipPath id="draw-area-clip">
      <rect x="${DRAW_AREA.x}" y="${DRAW_AREA.y}" width="${DRAW_AREA.width}" height="${DRAW_AREA.height}"/>
    </clipPath>
    ${Array.from(markerDefs.values()).join('\n    ')}
  </defs>
  ${renderTemplateSvg(page)}
  <g clip-path="url(#draw-area-clip)">
    ${layerGroupsMarkup}
  </g>
</svg>`;
}

export function downloadSvg(svgMarkup: string, filename: string): void {
  const safe = filename.trim().replace(/[^a-zA-Z0-9_-]+/g, '_').toLowerCase() || 'routemap';
  const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safe}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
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

/**
 * Parses an SVG string into an editable RouteMap Maker MapPage.
 * - If exported by RouteMap Maker, restores 100% of fields, layers, houses, symbols, text, lines, and shapes losslessly.
 * - If from an external SVG editor (Inkscape, Illustrator, diagrams.net, Canva), converts vector elements cleanly.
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
      if (parsed && Array.isArray(parsed.objects) && parsed.fields && parsed.houseSettings) {
        return {
          page: {
            ...parsed,
            id: generateId('page'),
            name: parsed.name || fallbackName,
            layerOrder: parsed.layerOrder || [...DEFAULT_LAYER_ORDER],
          },
          exact: true,
        };
      }
    } catch {
      // Fallback to generic SVG parsing below
    }
  }

  // 2. Generic external SVG import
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
    const wAttr = parseFloat(svgEl.getAttribute('width') || '');
    const hAttr = parseFloat(svgEl.getAttribute('height') || '');
    if (wAttr > 0 && hAttr > 0) {
      vbW = wAttr;
      vbH = hAttr;
    }
  }

  // Scale external SVG neatly into main drawing area
  const targetW = 920;
  const targetH = 700;
  const fitScale = Math.min(targetW / vbW, targetH / vbH);
  const offsetX = 220 + (targetW - vbW * fitScale) / 2 - vbX * fitScale;
  const offsetY = 90 + (targetH - vbH * fitScale) / 2 - vbY * fitScale;
  const tx = (v: number) => Math.round((v * fitScale + offsetX) * 10) / 10;
  const ty = (v: number) => Math.round((v * fitScale + offsetY) * 10) / 10;

  const objects: MapObject[] = [];
  const elements = svgEl.querySelectorAll('rect, circle, ellipse, line, polyline, polygon, text');

  elements.forEach((el) => {
    if (el.closest('defs, metadata, marker')) return;
    const tag = el.tagName.toLowerCase();
    const fill = el.getAttribute('fill') || (tag === 'text' ? '#111827' : 'transparent');
    const stroke = el.getAttribute('stroke') || (tag === 'text' ? 'transparent' : '#111827');
    const sw = Math.max(1, parseFloat(el.getAttribute('stroke-width') || '1.5') * fitScale);
    const opacity = Math.min(1, Math.max(0.05, parseFloat(el.getAttribute('opacity') || '1')));

    if (tag === 'rect') {
      const x = parseFloat(el.getAttribute('x') || '0');
      const y = parseFloat(el.getAttribute('y') || '0');
      const w = parseFloat(el.getAttribute('width') || '0') * fitScale;
      const h = parseFloat(el.getAttribute('height') || '0') * fitScale;
      if (w < 2 || h < 2) return;
      objects.push({
        id: generateId('shape'),
        type: 'shape',
        shapeKind: 'rectangle',
        x: tx(x),
        y: ty(y),
        width: Math.round(w),
        height: Math.round(h),
        fill: fill === 'none' ? 'transparent' : fill,
        stroke: stroke === 'none' ? 'transparent' : stroke,
        strokeWidth: sw,
        closed: true,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity,
        visible: true,
        locked: false,
      });
    } else if (tag === 'circle') {
      const cx = parseFloat(el.getAttribute('cx') || '0');
      const cy = parseFloat(el.getAttribute('cy') || '0');
      const r = parseFloat(el.getAttribute('r') || '0') * fitScale;
      if (r < 1.5) return;
      objects.push({
        id: generateId('shape'),
        type: 'shape',
        shapeKind: 'circle',
        x: tx(cx) - r,
        y: ty(cy) - r,
        width: Math.round(r * 2),
        height: Math.round(r * 2),
        fill: fill === 'none' ? 'transparent' : fill,
        stroke: stroke === 'none' ? 'transparent' : stroke,
        strokeWidth: sw,
        closed: true,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity,
        visible: true,
        locked: false,
      });
    } else if (tag === 'ellipse') {
      const cx = parseFloat(el.getAttribute('cx') || '0');
      const cy = parseFloat(el.getAttribute('cy') || '0');
      const rx = parseFloat(el.getAttribute('rx') || '0') * fitScale;
      const ry = parseFloat(el.getAttribute('ry') || '0') * fitScale;
      if (rx < 1.5 || ry < 1.5) return;
      objects.push({
        id: generateId('shape'),
        type: 'shape',
        shapeKind: 'ellipse',
        x: tx(cx) - rx,
        y: ty(cy) - ry,
        width: Math.round(rx * 2),
        height: Math.round(ry * 2),
        fill: fill === 'none' ? 'transparent' : fill,
        stroke: stroke === 'none' ? 'transparent' : stroke,
        strokeWidth: sw,
        closed: true,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity,
        visible: true,
        locked: false,
      });
    } else if (tag === 'line') {
      const x1 = tx(parseFloat(el.getAttribute('x1') || '0'));
      const y1 = ty(parseFloat(el.getAttribute('y1') || '0'));
      const x2 = tx(parseFloat(el.getAttribute('x2') || '0'));
      const y2 = ty(parseFloat(el.getAttribute('y2') || '0'));
      const hasDash = Boolean(el.getAttribute('stroke-dasharray'));
      objects.push({
        id: generateId('line'),
        type: 'line',
        lineKind: 'street',
        x: x1,
        y: y1,
        points: [0, 0, x2 - x1, y2 - y1],
        stroke: stroke === 'none' ? '#111827' : stroke,
        strokeWidth: sw,
        lineStyle: hasDash ? 'dashed' : 'solid',
        tension: 0,
        arrowStart: false,
        arrowEnd: Boolean(el.getAttribute('marker-end')),
        closed: false,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity,
        visible: true,
        locked: false,
      });
    } else if (tag === 'polyline' || tag === 'polygon') {
      const raw = parsePointsList(el.getAttribute('points'));
      if (raw.length < 4) return;
      const absPts = raw.map((v, i) => (i % 2 === 0 ? tx(v) : ty(v)));
      const x0 = absPts[0];
      const y0 = absPts[1];
      const rel = absPts.map((v, i) => (i % 2 === 0 ? v - x0 : v - y0));
      const isClosed = tag === 'polygon';
      if (isClosed && fill !== 'none' && fill !== 'transparent') {
        objects.push({
          id: generateId('shape'),
          type: 'shape',
          shapeKind: 'polygon',
          x: x0,
          y: y0,
          width: 100,
          height: 100,
          points: rel,
          fill,
          stroke: stroke === 'none' ? 'transparent' : stroke,
          strokeWidth: sw,
          closed: true,
          rotation: 0,
          scaleX: 1,
          scaleY: 1,
          opacity,
          visible: true,
          locked: false,
        });
      } else {
        objects.push({
          id: generateId('line'),
          type: 'line',
          lineKind: 'street',
          x: x0,
          y: y0,
          points: rel,
          stroke: stroke === 'none' ? '#111827' : stroke,
          strokeWidth: sw,
          lineStyle: el.getAttribute('stroke-dasharray') ? 'dashed' : 'solid',
          tension: 0,
          arrowStart: false,
          arrowEnd: Boolean(el.getAttribute('marker-end')),
          closed: isClosed,
          rotation: 0,
          scaleX: 1,
          scaleY: 1,
          opacity,
          visible: true,
          locked: false,
        });
      }
    } else if (tag === 'text') {
      const content = (el.textContent || '').trim();
      if (!content) return;
      const x = tx(parseFloat(el.getAttribute('x') || '0'));
      const y = ty(parseFloat(el.getAttribute('y') || '0'));
      const fs = Math.max(
        8,
        Math.min(72, Math.round(parseFloat(el.getAttribute('font-size') || '14') * fitScale))
      );
      const isUrdu = /[\u0600-\u06FF\u0750-\u077F]/.test(content);
      objects.push({
        id: generateId('text'),
        type: 'text',
        x,
        y: y - fs,
        text: content,
        fontSize: fs,
        fontFamily: isUrdu
          ? '"Noto Nastaliq Urdu", "Noto Sans Arabic", serif'
          : '"DM Sans", sans-serif',
        fontStyle: el.getAttribute('font-weight') === '700' ? 'bold' : 'normal',
        fill: fill === 'none' ? '#111827' : fill,
        align: isUrdu ? 'right' : 'left',
        direction: isUrdu ? 'rtl' : 'ltr',
        width: Math.max(80, Math.round(content.length * fs * 0.65)),
        backgroundColor: '#ffffff',
        showBackground: false,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity,
        visible: true,
        locked: false,
      });
    }
  });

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
        numberPosition: 'bottom',
      },
      layerOrder: [...DEFAULT_LAYER_ORDER],
      objects,
    },
    exact: false,
  };
}

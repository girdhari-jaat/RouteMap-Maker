import {
  LegendItem,
  LineKind,
  LineStyle,
  MapDirection,
  MapPage,
  PageOrientation,
  SymbolKind,
  TemplateFields,
  TemplateOffsets,
} from '../types/map';

// A4 Landscape 297 x 210 mm at exactly 4 logical px / mm
export const PAGE_WIDTH = 1188;
export const PAGE_HEIGHT = 840;
export const PAGE_MARGIN = 10;
export const GRID_SIZE = 16;

// Main white drawing area bounds (outside left panel & top header)
export const DRAW_AREA = {
  x: 194,
  y: 62,
  width: 980,
  height: 762,
};

export const TEMPLATE_COLORS = {
  outerBorder: '#8b2f88', // thin purple/pink outer border
  panelBorder: '#1d3c78', // dark navy inner borders from reference
  titleBlue: '#1c2b93',
  startBlue: '#1129c6',
  endRed: '#dc1e1e',
  cvsPurple: '#7f4ca5',
  roadPurple: '#7d4483',
  streetGrey: '#9ea2a6',
  ucPink: '#c8237e',
  areaGreen: '#16803c',
  teamOrange: '#ea7a1f',
  footprintBlue: '#1d56a8',
  houseBrown: '#b87344',
  houseTint: '#fff3e8',
  hillFill: '#f5cfa6',
  hillStroke: '#d99a5e',
};

export const DEFAULT_TEMPLATE_OFFSETS: TemplateOffsets = {
  infoPanel: { x: 14, y: 14 },
  compass: { x: 100, y: 292 },
  legend: { x: 14, y: 382 },
  header: { x: 194, y: 14 },
};

export const INFO_PANEL_SIZE = { width: 172, height: 190 };
export const LEGEND_PANEL_SIZE = { width: 172, height: 444 };
export const HEADER_PANEL_SIZE = { width: 980, height: 44 };

export interface PageLayout {
  orientation: PageOrientation;
  isPortrait: boolean;
  width: number;
  height: number;
  mmWidth: number;
  mmHeight: number;
  drawArea: { x: number; y: number; width: number; height: number };
  defaultOffsets: TemplateOffsets;
  infoSize: { width: number; height: number };
  compassSize: number;
  legendSize: { width: number; height: number };
  headerSize: { width: number; height: number };
  label: string;
}

export const LANDSCAPE_LAYOUT: PageLayout = {
  orientation: 'landscape',
  isPortrait: false,
  width: PAGE_WIDTH,
  height: PAGE_HEIGHT,
  mmWidth: 297,
  mmHeight: 210,
  drawArea: DRAW_AREA,
  defaultOffsets: DEFAULT_TEMPLATE_OFFSETS,
  infoSize: INFO_PANEL_SIZE,
  compassSize: 112,
  legendSize: LEGEND_PANEL_SIZE,
  headerSize: HEADER_PANEL_SIZE,
  label: 'A4 Landscape',
};

// A4 Portrait 210 x 297 mm at 4 logical px / mm — Bottom-strip template layout
export const PORTRAIT_LAYOUT: PageLayout = {
  orientation: 'portrait',
  isPortrait: true,
  width: 840,
  height: 1188,
  mmWidth: 210,
  mmHeight: 297,
  drawArea: {
    x: 14,
    y: 62,
    width: 812,
    height: 874,
  },
  defaultOffsets: {
    header: { x: 14, y: 14 },
    infoPanel: { x: 14, y: 942 },
    compass: { x: 278, y: 1058 },
    legend: { x: 336, y: 942 },
  },
  infoSize: { width: 206, height: 232 },
  compassSize: 94,
  legendSize: { width: 490, height: 232 },
  headerSize: { width: 812, height: 44 },
  label: 'A4 Portrait',
};

export function getPageOrientation(
  page?: Pick<MapPage, 'orientation'> | null
): PageOrientation {
  return page?.orientation === 'portrait' ? 'portrait' : 'landscape';
}

export function getPageLayout(orientation?: PageOrientation): PageLayout {
  return orientation === 'portrait' ? PORTRAIT_LAYOUT : LANDSCAPE_LAYOUT;
}

export const DIRECTION_OPTIONS: Array<{
  value: MapDirection;
  label: string;
  rotation: number;
}> = [
  { value: 'N', label: 'North', rotation: 0 },
  { value: 'E', label: 'East', rotation: 90 },
  { value: 'S', label: 'South', rotation: 180 },
  { value: 'W', label: 'West', rotation: 270 },
];

export function getCompassOrientation(direction: MapDirection = 'N'): {
  top: MapDirection;
  right: MapDirection;
  bottom: MapDirection;
  left: MapDirection;
  northAngle: number;
} {
  switch (direction) {
    case 'E':
      return { top: 'E', right: 'S', bottom: 'W', left: 'N', northAngle: -90 };
    case 'S':
      return { top: 'S', right: 'W', bottom: 'N', left: 'E', northAngle: 180 };
    case 'W':
      return { top: 'W', right: 'N', bottom: 'E', left: 'S', northAngle: 90 };
    default:
      return { top: 'N', right: 'E', bottom: 'S', left: 'W', northAngle: 0 };
  }
}

export const DEFAULT_TEMPLATE_FIELDS: TemplateFields = {
  uc: '',
  aic: '',
  aicNo: '',
  teamNo: '',
  dayNo: '1',
  housesOverride: '',
  schM: '',
  villageName: '',
  firstHouseLabel: '',
  endHouseLabel: '',
  cvsLabel: '',
  direction: 'N',
};

export interface LinePreset {
  kind: LineKind;
  label: string;
  stroke: string;
  strokeWidth: number;
  lineStyle: LineStyle;
  dash: number[];
  arrowStart: boolean;
  arrowEnd: boolean;
}

export const LINE_PRESETS: Record<LineKind, LinePreset> = {
  road: {
    kind: 'road',
    label: 'Road',
    stroke: '#4f6372',
    strokeWidth: 24,
    lineStyle: 'solid',
    dash: [],
    arrowStart: false,
    arrowEnd: false,
  },
  street: {
    kind: 'street',
    label: 'Street',
    stroke: '#facc15',
    strokeWidth: 8,
    lineStyle: 'solid',
    dash: [],
    arrowStart: false,
    arrowEnd: false,
  },
  uc_boundary: {
    kind: 'uc_boundary',
    label: 'U.C Boundary',
    stroke: '#c8237e',
    strokeWidth: 6,
    lineStyle: 'dashed',
    dash: [10, 7, 2.5, 7, 2.5, 7],
    arrowStart: false,
    arrowEnd: false,
  },
  area_boundary: {
    kind: 'area_boundary',
    label: 'Area Boundary',
    stroke: '#ea7a1f',
    strokeWidth: 5,
    lineStyle: 'dashed',
    dash: [12, 8],
    arrowStart: false,
    arrowEnd: false,
  },
  team_boundary: {
    kind: 'team_boundary',
    label: 'Team Boundary',
    stroke: '#16803c',
    strokeWidth: 4,
    lineStyle: 'dotted',
    dash: [4, 6],
    arrowStart: false,
    arrowEnd: false,
  },
  footprint: {
    kind: 'footprint',
    label: 'FootPrint',
    stroke: '#1d56a8',
    strokeWidth: 2,
    lineStyle: 'dashed',
    dash: [10, 6],
    arrowStart: false,
    arrowEnd: true,
  },
  arrow_line: {
    kind: 'arrow_line',
    label: 'Arrow',
    stroke: '#1d56a8',
    strokeWidth: 2.5,
    lineStyle: 'solid',
    dash: [],
    arrowStart: false,
    arrowEnd: true,
  },
  double_arrow: {
    kind: 'double_arrow',
    label: 'Double Arrow',
    stroke: '#1d56a8',
    strokeWidth: 2.5,
    lineStyle: 'solid',
    dash: [],
    arrowStart: false,
    arrowEnd: true,
  },
  watercourse: {
    kind: 'watercourse',
    label: 'Watercourse',
    stroke: '#5eead4',
    strokeWidth: 10,
    lineStyle: 'solid',
    dash: [],
    arrowStart: false,
    arrowEnd: false,
  },
  canal: {
    kind: 'canal',
    label: 'Canal',
    stroke: '#1d4ed8',
    strokeWidth: 10,
    lineStyle: 'solid',
    dash: [],
    arrowStart: false,
    arrowEnd: false,
  },
  railway: {
    kind: 'railway',
    label: 'Railway',
    stroke: '#111827',
    strokeWidth: 9,
    lineStyle: 'solid',
    dash: [],
    arrowStart: false,
    arrowEnd: false,
  },
};

export const LINE_ORDER: LineKind[] = [
  'road',
  'street',
  'uc_boundary',
  'area_boundary',
  'team_boundary',
  'footprint',
  'arrow_line',
  'double_arrow',
  'watercourse',
  'canal',
  'railway',
];

export function getDashArray(
  style: LineStyle,
  strokeWidth: number,
  lineKind?: LineKind
): number[] {
  if (style === 'dashed' && lineKind === 'uc_boundary') {
    const w = Math.max(2, strokeWidth);
    const longDash = w * 5;
    const shortDash = w * 1.2;
    const gap = w * 2.1;
    return [longDash, gap, shortDash, gap, shortDash, gap];
  }
  if (style === 'dashed') {
    const seg = Math.max(8, strokeWidth * 2.8);
    return [seg, Math.max(5, strokeWidth * 1.6)];
  }
  if (style === 'dotted') {
    const dot = Math.max(2, strokeWidth * 0.9);
    return [dot, Math.max(4, strokeWidth * 1.8)];
  }
  return [];
}

export interface SymbolMeta {
  kind: SymbolKind;
  label: string;
  defaultSize: number;
  supportsLabel?: boolean;
}

export const SYMBOL_LIBRARY: SymbolMeta[] = [
  { kind: 'house_hold', label: 'House Hold', defaultSize: 28 },
  { kind: 'settlement', label: 'Settlement', defaultSize: 42, supportsLabel: true },
  { kind: 'cvs', label: 'C.Vaccine: Site', defaultSize: 28 },
  { kind: 'shop', label: 'Shop', defaultSize: 24 },
  { kind: 'mosque', label: 'Mosque', defaultSize: 26 },
  { kind: 'dargah', label: 'Dargah/Mazar', defaultSize: 26 },
  { kind: 'temple', label: 'Temple', defaultSize: 36 },
  { kind: 'school', label: 'School', defaultSize: 50, supportsLabel: true },
  { kind: 'madarsa', label: 'Madarsa', defaultSize: 34, supportsLabel: true },
  { kind: 'health_house', label: 'Health House', defaultSize: 36 },
  { kind: 'health_facility', label: 'TSC', defaultSize: 50, supportsLabel: true },
  { kind: 'mmp', label: 'MMP', defaultSize: 36 },
  { kind: 'brick_kiln', label: 'Brick Kiln', defaultSize: 36, supportsLabel: true },
  { kind: 'start_house', label: 'Start House', defaultSize: 50 },
  { kind: 'end_house', label: 'End House', defaultSize: 50 },
  { kind: 'tree', label: 'Tree', defaultSize: 28 },
  { kind: 'tree_2', label: 'Tree 2', defaultSize: 50 },
  { kind: 'flower', label: 'Flower', defaultSize: 28 },
  { kind: 'garden', label: 'Garden', defaultSize: 120, supportsLabel: true },
  { kind: 'hill', label: 'Hill', defaultSize: 72, supportsLabel: true },
  { kind: 'pond', label: 'Pond', defaultSize: 56, supportsLabel: true },
  { kind: 'water_tank', label: 'Water Tank', defaultSize: 28 },
  { kind: 'market', label: 'Market', defaultSize: 36, supportsLabel: true },
  { kind: 'petrol_pump', label: 'Petrol Pump', defaultSize: 32, supportsLabel: true },
  { kind: 'tower', label: 'Tower', defaultSize: 50, supportsLabel: true },
  { kind: 'hotel', label: 'Hotel', defaultSize: 28, supportsLabel: true },
  { kind: 'transit_point', label: 'Team (T)', defaultSize: 34, supportsLabel: true },
  { kind: 'aic_point', label: 'AIC', defaultSize: 42, supportsLabel: true },
  { kind: 'compass', label: 'Compass', defaultSize: 64 },
];

export type { LegendItem };

// Exact 18 permanent legend entries matching Reference 3
export const LEGEND_ITEMS: LegendItem[] = [
  { id: 'road', label: 'Road', kind: 'line', lineKind: 'road' },
  { id: 'street', label: 'Street', kind: 'line', lineKind: 'street' },
  { id: 'uc_boundary', label: 'U.C Boundary', kind: 'line', lineKind: 'uc_boundary' },
  { id: 'area_boundary', label: 'Area Boundary', kind: 'line', lineKind: 'area_boundary' },
  { id: 'team_boundary', label: 'Team Boundary', kind: 'line', lineKind: 'team_boundary' },
  { id: 'footprint', label: 'FootPrint', kind: 'line', lineKind: 'footprint' },
  { id: 'house_hold', label: 'House Hold', kind: 'symbol', symbolKind: 'house_hold' },
  { id: 'settlement', label: 'Settlement', kind: 'symbol', symbolKind: 'settlement' },
  { id: 'cvs', label: 'C.Vaccine: Site', kind: 'symbol', symbolKind: 'cvs' },
  { id: 'shop', label: 'Shop', kind: 'symbol', symbolKind: 'shop' },
  { id: 'mosque', label: 'Mosque', kind: 'symbol', symbolKind: 'mosque' },
  { id: 'madarsa', label: 'Madarsa', kind: 'symbol', symbolKind: 'madarsa' },
  { id: 'temple', label: 'Temple', kind: 'symbol', symbolKind: 'temple' },
  { id: 'school', label: 'School', kind: 'symbol', symbolKind: 'school' },
  { id: 'health_house', label: 'Health House', kind: 'symbol', symbolKind: 'health_house' },
  { id: 'mmp', label: 'MMP', kind: 'symbol', symbolKind: 'mmp' },
  { id: 'start_house', label: 'Start House', kind: 'symbol', symbolKind: 'start_house' },
  { id: 'end_house', label: 'End House', kind: 'symbol', symbolKind: 'end_house' },
];

export function getPageLegendItems(legendItems?: LegendItem[]): LegendItem[] {
  if (legendItems && legendItems.length === LEGEND_ITEMS.length) {
    return legendItems;
  }
  return LEGEND_ITEMS;
}

export const MAP_SWATCHES = [
  '#111827',
  '#1d4ed8',
  '#dc2626',
  '#16803c',
  '#7d4483',
  '#c8237e',
  '#ea7a1f',
  '#b87344',
  '#64748b',
  '#f5cfa6',
  '#fef3c7',
  '#dbeafe',
  '#dcfce7',
  '#fce7f3',
  '#ffffff',
];

export const TEXT_BG_SWATCHES: Array<{ label: string; value: string }> = [
  { label: 'White', value: '#ffffff' },
  { label: 'Light Yellow', value: '#fef9c3' },
  { label: 'Light Orange', value: '#ffedd5' },
  { label: 'Light Green', value: '#dcfce7' },
  { label: 'Light Blue', value: '#dbeafe' },
  { label: 'Light Red', value: '#fee2e2' },
  { label: 'Light Purple', value: '#f3e8ff' },
];

export const FONT_FAMILIES = [
  { label: 'DM Sans (EN)', value: '"DM Sans", sans-serif' },
  { label: 'Nastaliq Urdu', value: '"Noto Nastaliq Urdu", "Noto Sans Arabic", serif' },
  { label: 'Sans Urdu/AR', value: '"Noto Sans Arabic", "DM Sans", sans-serif' },
  { label: 'Mono', value: '"IBM Plex Mono", monospace' },
];

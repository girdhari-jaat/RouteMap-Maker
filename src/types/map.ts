export type ToolMode =
  | 'SELECT'
  | 'TEXT'
  | 'HOUSE'
  | 'LINE'
  | 'SYMBOL'
  | 'SHAPE'
  | 'ERASE';

export type HousePlacementMode = 'single' | 'area' | 'swipe';

export type LineKind =
  | 'road'
  | 'street'
  | 'uc_boundary'
  | 'area_boundary'
  | 'team_boundary'
  | 'footprint'
  | 'arrow_line'
  | 'double_arrow'
  | 'watercourse'
  | 'canal'
  | 'railway';

export type LineStyle = 'solid' | 'dashed' | 'dotted';

export type HouseStatus =
  | 'normal'
  | 'start'
  | 'end'
  | 'refusal'
  | 'locked'
  | 'cvs';

export type HouseNumberPosition = 'bottom' | 'inside' | 'top' | 'right';

export type SymbolKind =
  | 'house_hold'
  | 'settlement'
  | 'cvs'
  | 'shop'
  | 'mosque'
  | 'dargah'
  | 'temple'
  | 'school'
  | 'madarsa'
  | 'health_house'
  | 'health_facility'
  | 'mmp'
  | 'brick_kiln'
  | 'start_house'
  | 'end_house'
  | 'tree'
  | 'garden'
  | 'hill'
  | 'watercourse'
  | 'canal'
  | 'water_tank'
  | 'compass'
  | 'pond'
  | 'market'
  | 'petrol_pump'
  | 'tree_2'
  | 'flower'
  | 'railway'
  | 'tower'
  | 'hotel'
  | 'transit_point'
  | 'aic_point';

export type ShapeKind =
  | 'rectangle'
  | 'circle'
  | 'ellipse'
  | 'polygon'
  | 'freehand';

export type TextDirection = 'ltr' | 'rtl';
export type TextAlign = 'left' | 'center' | 'right';

export interface BaseMapObject {
  id: string;
  type: 'text' | 'house' | 'line' | 'symbol' | 'shape';
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
  name?: string;
}

export interface TextObject extends BaseMapObject {
  type: 'text';
  text: string;
  fontSize: number;
  fontFamily: string;
  fontStyle: 'normal' | 'bold' | 'italic' | 'bold italic';
  fill: string;
  align: TextAlign;
  direction: TextDirection;
  language?: 'en' | 'ur' | 'sd';
  width: number;
  backgroundColor: string;
  showBackground: boolean;
}

export interface HouseObject extends BaseMapObject {
  type: 'house';
  houseNumber: number;
  label?: string;
  status: HouseStatus;
  size: number;
  numberFontSize: number;
  numberPosition: HouseNumberPosition;
  strokeColor: string;
  fillColor: string;
}

export interface LineObject extends BaseMapObject {
  type: 'line';
  lineKind: LineKind;
  points: number[]; // relative to x,y
  stroke: string;
  strokeWidth: number;
  lineStyle: LineStyle;
  tension: number;
  arrowStart: boolean;
  arrowEnd: boolean;
  closed: boolean;
  smartFootprint?: boolean;
  fromHouseId?: string;
  toHouseId?: string;
  userAdjusted?: boolean;
}

export interface SymbolObject extends BaseMapObject {
  type: 'symbol';
  symbolKind: SymbolKind;
  size: number;
  color?: string;
  label?: string;
  labelFontSize?: number;
  labelDirection?: TextDirection;
}

export interface ShapeObject extends BaseMapObject {
  type: 'shape';
  shapeKind: ShapeKind;
  width: number;
  height: number;
  points?: number[]; // for polygon / freehand relative to x,y
  fill: string;
  stroke: string;
  strokeWidth: number;
  closed: boolean;
}

export type MapObject =
  | TextObject
  | HouseObject
  | LineObject
  | SymbolObject
  | ShapeObject;

export type MapDirection = 'N' | 'E' | 'S' | 'W';

export interface TemplateFields {
  uc: string;
  aic: string;
  aicNo?: string;
  teamNo: string;
  dayNo: string;
  housesOverride: string; // empty = auto calculated from HouseObjects
  schM: string;
  villageName: string;
  firstHouseLabel: string;
  endHouseLabel: string;
  cvsLabel?: string;
  direction?: MapDirection;
}

export interface TemplateOffsets {
  infoPanel: { x: number; y: number };
  compass: { x: number; y: number };
  legend: { x: number; y: number };
  header: { x: number; y: number };
}

export interface HouseSettings {
  startNumber: number;
  nextNumber: number;
  size: number;
  numberFontSize: number;
  numberPosition: HouseNumberPosition;
  smartFootprint?: boolean;
}

export interface TextSettings {
  fontSize: number;
  fontFamily: string;
  fontStyle: 'normal' | 'bold' | 'italic' | 'bold italic';
  fill: string;
  direction: TextDirection;
  language?: 'en' | 'ur' | 'sd';
  align: TextAlign;
  showBackground: boolean;
  backgroundColor: string;
}

export interface LineSettings {
  kind: LineKind;
  stroke: string;
  strokeWidth: number;
  lineStyle: LineStyle;
  tension: number;
  arrowStart: boolean;
  arrowEnd: boolean;
}

export interface ShapeSettings {
  kind: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
}

export type LayerGroupId =
  | 'roads_lines'
  | 'shapes'
  | 'symbols'
  | 'houses'
  | 'footprint'
  | 'text';

export interface LayerGroupState {
  visible: boolean;
  locked: boolean;
}

export interface TraceImage {
  dataUrl: string;
  x: number;
  y: number;
  width: number;
  height: number;
  scale: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
  name?: string;
}

export interface LegendItem {
  id: string;
  label: string;
  kind: 'line' | 'symbol';
  lineKind?: LineKind;
  symbolKind?: SymbolKind;
}

export type PageOrientation = 'landscape' | 'portrait';

export interface MapPage {
  id: string;
  name: string;
  orientation?: PageOrientation;
  fields: TemplateFields;
  houseSettings: HouseSettings;
  objects: MapObject[];
  templateOffsets?: Partial<TemplateOffsets>;
  legendItems?: LegendItem[];
  layerOrder?: LayerGroupId[];
  layerState?: Partial<Record<LayerGroupId, LayerGroupState>>;
  suppressedFootprints?: string[];
  traceImage?: TraceImage;
}

export interface RouteMapProject {
  id: string;
  version: number;
  title: string;
  updatedAt: number;
  pages: MapPage[];
  activePageId: string;
}

export interface SelectionBox {
  visible: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface ContextMenuState {
  visible: boolean;
  screenX: number;
  screenY: number;
  targetId: string | null;
}

export interface ActiveTemplateEdit {
  field: keyof TemplateFields;
  label: string;
  rect: { x: number; y: number; w: number; h: number };
  direction?: TextDirection;
}

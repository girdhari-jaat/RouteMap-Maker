import { DEFAULT_LAYER_ORDER } from '../constants/layers';
import { DEFAULT_TEMPLATE_FIELDS, LINE_PRESETS } from '../constants/template';
import {
  HouseObject,
  LineObject,
  MapObject,
  MapPage,
  SymbolObject,
  TextObject,
} from '../types/map';
import { generateId } from './id';
import { reconcileSmartFootprints } from './smartFootprint';

function makeLine(
  lineKind: LineObject['lineKind'],
  x: number,
  y: number,
  points: number[],
  overrides?: Partial<LineObject>
): LineObject {
  const preset = LINE_PRESETS[lineKind];
  return {
    id: generateId('line'),
    type: 'line',
    lineKind,
    x,
    y,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    opacity: 1,
    visible: true,
    locked: false,
    points,
    stroke: preset.stroke,
    strokeWidth: preset.strokeWidth,
    lineStyle: preset.lineStyle,
    tension: 0,
    arrowStart: preset.arrowStart,
    arrowEnd: preset.arrowEnd,
    closed: false,
    ...overrides,
  };
}

function makeHouse(
  num: number,
  x: number,
  y: number,
  status: HouseObject['status'] = 'normal'
): HouseObject {
  return {
    id: generateId('house'),
    type: 'house',
    x,
    y,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    opacity: 1,
    visible: true,
    locked: false,
    houseNumber: num,
    status,
    size: 40,
    numberFontSize: 12,
    numberPosition: 'inside',
    strokeColor: '#b87344',
    fillColor: '#fff8f1',
  };
}

function makeSymbol(
  symbolKind: SymbolObject['symbolKind'],
  x: number,
  y: number,
  size: number,
  label?: string
): SymbolObject {
  return {
    id: generateId('sym'),
    type: 'symbol',
    symbolKind,
    x,
    y,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    opacity: 1,
    visible: true,
    locked: false,
    size,
    label,
  };
}

function makeText(
  text: string,
  x: number,
  y: number,
  overrides?: Partial<TextObject>
): TextObject {
  return {
    id: generateId('text'),
    type: 'text',
    x,
    y,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    opacity: 1,
    visible: true,
    locked: false,
    text,
    fontSize: 14,
    fontFamily: '"DM Sans", sans-serif',
    fontStyle: 'bold',
    fill: '#1e293b',
    align: 'left',
    direction: 'ltr',
    width: 170,
    backgroundColor: '#fef9c3',
    showBackground: false,
    ...overrides,
  };
}

/**
 * Builds a clean, realistic A4 Landscape demo Polio Route Map for first-time launch.
 * Positioned neatly inside LANDSCAPE_LAYOUT.drawArea (x: 194..1174, y: 62..824).
 */
export function createDemoPage1(): MapPage {
  const objects: MapObject[] = [
    // Main Road & connecting streets
    makeLine('road', 224, 240, [0, 0, 918, 0]),
    makeLine('street', 490, 240, [0, 0, 0, 495]),
    makeLine('street', 490, 520, [0, 0, 470, 0]),

    // Subtle dashed team boundary frame around the microplan block
    makeLine('team_boundary', 360, 275, [0, 0, 680, 0, 680, 475, 0, 475, 0, 0], {
      closed: true,
      strokeWidth: 3.5,
    }),

    // Landmarks
    makeSymbol('school', 345, 160, 50, 'Govt High School'),
    makeSymbol('mosque', 665, 175, 30, 'Jamia Masjid'),
    makeSymbol('health_house', 960, 170, 38, 'Health House'),
    makeSymbol('aic_point', 285, 315, 42, 'AIC-1'),
    makeSymbol('transit_point', 1085, 315, 36, 'T-4'),
    makeSymbol('settlement', 740, 395, 42, 'Gharibabad'),
    makeSymbol('shop', 555, 315, 26),
    makeSymbol('tree', 255, 175, 30),
    makeSymbol('tree', 1105, 175, 30),

    // Street / Road labels
    makeText('Main GT Road', 760, 212, {
      fontSize: 13,
      fill: '#0f172a',
      showBackground: true,
      backgroundColor: '#ffffff',
      width: 112,
      align: 'center',
    }),
    makeText('Street 1', 402, 420, {
      fontSize: 12,
      fill: '#334155',
      width: 70,
    }),
    makeText('Street 2', 705, 535, {
      fontSize: 12,
      fill: '#334155',
      width: 70,
    }),

    // Houses #1–#12 along Street 1 & Street 2 (with Start #1, Locked #7, End #12)
    makeHouse(1, 448, 300, 'start'),
    makeHouse(2, 448, 355),
    makeHouse(3, 448, 410),
    makeHouse(4, 448, 465),
    makeHouse(5, 448, 520),
    // Corner turn onto Street 2 (top side going right)
    makeHouse(6, 545, 476),
    makeHouse(7, 610, 476, 'locked'),
    makeHouse(8, 675, 476),
    makeHouse(9, 740, 476),
    makeHouse(10, 805, 476),
    // Return bend down right side of Street 2
    makeHouse(11, 870, 566),
    makeHouse(12, 805, 566, 'end'),
  ];

  const basePage: MapPage = {
    id: generateId('page'),
    name: 'Page-1',
    orientation: 'landscape',
    fields: {
      ...DEFAULT_TEMPLATE_FIELDS,
      uc: '12',
      aic: 'Ali Khan',
      aicNo: 'AIC-1',
      teamNo: 'T-4',
      dayNo: '1',
      villageName: 'Gulshan Colony',
      firstHouseLabel: '1',
      endHouseLabel: '12',
      direction: 'N',
    },
    houseSettings: {
      startNumber: 1,
      nextNumber: 13,
      size: 40,
      numberFontSize: 12,
      numberPosition: 'inside',
      smartFootprint: true,
    },
    layerOrder: [...DEFAULT_LAYER_ORDER],
    objects,
  };

  const reconciled = reconcileSmartFootprints(basePage);
  return {
    ...basePage,
    objects: reconciled.objects,
    suppressedFootprints: reconciled.suppressedFootprints,
  };
}

import { create } from 'zustand';
import {
  DEFAULT_TEMPLATE_FIELDS,
  LATIN_FONT,
  LEGEND_ITEMS,
  LINE_PRESETS,
  MAP_SWATCHES,
  SYMBOL_LIBRARY,
  UNIQUE_PAGE_SYMBOLS,
  deriveShapeStrokeColor,
  getAutoCvsLabel,
  getPageLayout,
  getPageLegendItems,
  getPageOrientation,
} from '../constants/template';
import {
  DEFAULT_LAYER_ORDER,
  getLayerGroupState,
  getObjectLayerGroup,
  getPageLayerOrder,
} from '../constants/layers';
import {
  ActiveTemplateEdit,
  ContextMenuState,
  HouseObject,
  HousePlacementMode,
  HouseSettings,
  HouseStatus,
  LayerGroupId,
  LegendItem,
  LineKind,
  LineObject,
  LineSettings,
  MapObject,
  MapPage,
  PageOrientation,
  RouteMapProject,
  ShapeKind,
  ShapeSettings,
  SymbolKind,
  SymbolObject,
  TemplateFields,
  TemplateOffsets,
  TextSettings,
  ToolMode,
  TraceImage,
} from '../types/map';
import { generateId } from '../utils/id';
import { snapPointToNearestStreet } from '../utils/mapTools';
import {
  footprintPairKey,
  isSmartFootprintEnabled,
  isSmartFootprintLine,
  reconcileSmartFootprints,
} from '../utils/smartFootprint';
import { loadProjectFromDb, saveProjectToDb } from '../utils/storage';

const MAX_HISTORY = 60;
const START_END_HOUSE_SIZE = 46;
const DEFAULT_HOUSE_SIZE = 40;

function getHouseSizeForStatus(
  status: HouseStatus,
  currentSize: number,
  defaultSize = DEFAULT_HOUSE_SIZE
): number {
  if (status === 'start' || status === 'end') {
    return currentSize <= defaultSize ? START_END_HOUSE_SIZE : currentSize;
  }
  return currentSize === START_END_HOUSE_SIZE ? defaultSize : currentSize;
}

function createBlankPage(
  dayIndex = 1,
  name?: string,
  orientation: PageOrientation = 'landscape'
): MapPage {
  return {
    id: generateId('page'),
    name: name || `Page-${dayIndex}`,
    orientation,
    fields: {
      ...DEFAULT_TEMPLATE_FIELDS,
      dayNo: String(dayIndex),
    },
    houseSettings: {
      startNumber: 1,
      nextNumber: 1,
      size: 40,
      numberFontSize: 12,
      numberPosition: 'inside',
      smartFootprint: true,
    },
    layerOrder: [...DEFAULT_LAYER_ORDER],
    objects: [],
  };
}

function getObjectBounds(obj: MapObject): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  if (obj.type === 'line') {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < obj.points.length; i += 2) {
      const px = obj.x + obj.points[i] * obj.scaleX;
      const py = obj.y + obj.points[i + 1] * obj.scaleY;
      if (px < minX) minX = px;
      if (py < minY) minY = py;
      if (px > maxX) maxX = px;
      if (py > maxY) maxY = py;
    }
    const pad = Math.max(4, obj.strokeWidth / 2);
    if (!Number.isFinite(minX)) {
      return { minX: obj.x - pad, minY: obj.y - pad, maxX: obj.x + pad, maxY: obj.y + pad };
    }
    return { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
  }
  if (obj.type === 'shape') {
    if ((obj.shapeKind === 'polygon' || obj.shapeKind === 'freehand') && obj.points && obj.points.length >= 2) {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < obj.points.length; i += 2) {
        const px = obj.x + obj.points[i] * obj.scaleX;
        const py = obj.y + obj.points[i + 1] * obj.scaleY;
        if (px < minX) minX = px;
        if (py < minY) minY = py;
        if (px > maxX) maxX = px;
        if (py > maxY) maxY = py;
      }
      const pad = Math.max(4, obj.strokeWidth / 2);
      if (Number.isFinite(minX)) {
        return { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
      }
    }
    const w = Math.abs(obj.width * obj.scaleX);
    const h = Math.abs(obj.height * obj.scaleY);
    return { minX: obj.x, minY: obj.y, maxX: obj.x + w, maxY: obj.y + h };
  }
  if (obj.type === 'house' || obj.type === 'symbol') {
    const half = (obj.size * Math.max(Math.abs(obj.scaleX), Math.abs(obj.scaleY))) / 2;
    return { minX: obj.x - half, minY: obj.y - half, maxX: obj.x + half, maxY: obj.y + half };
  }
  // text
  const w = Math.max(40, obj.width * Math.abs(obj.scaleX));
  const h = Math.max(18, obj.fontSize * 1.4 * Math.abs(obj.scaleY));
  return { minX: obj.x, minY: obj.y, maxX: obj.x + w, maxY: obj.y + h };
}

function fitObjectsIntoDrawArea(
  objects: MapObject[],
  oldDraw: { x: number; y: number; width: number; height: number },
  newDraw: { x: number; y: number; width: number; height: number }
): MapObject[] {
  if (objects.length === 0) return objects;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const obj of objects) {
    const b = getObjectBounds(obj);
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }
  if (!Number.isFinite(minX)) return objects;

  const contentW = Math.max(1, maxX - minX);
  const contentH = Math.max(1, maxY - minY);
  const pad = 24;
  const availW = Math.max(100, newDraw.width - pad * 2);
  const availH = Math.max(100, newDraw.height - pad * 2);
  const scale = Math.min(1, availW / contentW, availH / contentH);

  const srcCx = (minX + maxX) / 2;
  const srcCy = (minY + maxY) / 2;
  // Preserve relative offset if content fits easily, otherwise center cleanly in new draw area
  const dstCx =
    scale < 0.999
      ? newDraw.x + newDraw.width / 2
      : Math.max(
          newDraw.x + pad + (contentW * scale) / 2,
          Math.min(
            newDraw.x + newDraw.width - pad - (contentW * scale) / 2,
            srcCx - oldDraw.x + newDraw.x + (newDraw.width - oldDraw.width) / 2
          )
        );
  const dstCy =
    scale < 0.999
      ? newDraw.y + newDraw.height / 2
      : Math.max(
          newDraw.y + pad + (contentH * scale) / 2,
          Math.min(
            newDraw.y + newDraw.height - pad - (contentH * scale) / 2,
            srcCy - oldDraw.y + newDraw.y + (newDraw.height - oldDraw.height) / 2
          )
        );

  const mapX = (x: number) => dstCx + (x - srcCx) * scale;
  const mapY = (y: number) => dstCy + (y - srcCy) * scale;
  const scaled = scale < 0.999;

  return objects.map((obj) => {
    const nx = mapX(obj.x);
    const ny = mapY(obj.y);
    if (obj.type === 'line') {
      return {
        ...obj,
        x: nx,
        y: ny,
        points: scaled ? obj.points.map((v) => v * scale) : [...obj.points],
        strokeWidth: scaled ? Math.max(1, obj.strokeWidth * scale) : obj.strokeWidth,
      };
    }
    if (obj.type === 'shape') {
      return {
        ...obj,
        x: nx,
        y: ny,
        width: scaled ? obj.width * scale : obj.width,
        height: scaled ? obj.height * scale : obj.height,
        points: obj.points
          ? scaled
            ? obj.points.map((v) => v * scale)
            : [...obj.points]
          : undefined,
        strokeWidth: scaled ? Math.max(0.8, obj.strokeWidth * scale) : obj.strokeWidth,
      };
    }
    if (obj.type === 'house') {
      return {
        ...obj,
        x: nx,
        y: ny,
        size: scaled ? Math.max(16, obj.size * scale) : obj.size,
        numberFontSize: scaled ? Math.max(8, obj.numberFontSize * scale) : obj.numberFontSize,
      };
    }
    if (obj.type === 'symbol') {
      return {
        ...obj,
        x: nx,
        y: ny,
        size: scaled ? Math.max(14, obj.size * scale) : obj.size,
        labelFontSize:
          scaled && obj.labelFontSize ? Math.max(8, obj.labelFontSize * scale) : obj.labelFontSize,
      };
    }
    return {
      ...obj,
      x: nx,
      y: ny,
      width: scaled ? obj.width * scale : obj.width,
      fontSize: scaled ? Math.max(8, obj.fontSize * scale) : obj.fontSize,
    };
  });
}

const SHARED_TEMPLATE_FIELDS = new Set<keyof TemplateFields>([
  'uc',
  'villageName',
  'aic',
  'aicNo',
  'teamNo',
]);

function createBlankProject(): RouteMapProject {
  const page1 = createBlankPage(1, 'Page-1');
  const page2 = createBlankPage(2, 'Page-2', 'portrait');
  const page3 = createBlankPage(3, 'Page-3');
  return {
    id: generateId('proj'),
    version: 1,
    title: 'Polio Route Map',
    updatedAt: Date.now(),
    pages: [page1, page2, page3],
    activePageId: page1.id,
  };
}

function createInitialProject(): RouteMapProject {
  return createBlankProject();
}

function cloneObjects(objs: MapObject[]): MapObject[] {
  return JSON.parse(JSON.stringify(objs)) as MapObject[];
}

function computeSmallestUnusedHouseNumber(
  objects: MapObject[],
  startNumber: number
): number {
  const used = new Set<number>();
  for (const obj of objects) {
    if (obj.type === 'house') used.add(obj.houseNumber);
  }
  let candidate = Math.max(1, startNumber);
  while (used.has(candidate)) {
    candidate += 1;
  }
  return candidate;
}

function computeNextHouseNumber(page: MapPage): number {
  const used = new Set<number>();
  for (const obj of page.objects) {
    if (obj.type === 'house') {
      used.add(obj.houseNumber);
    }
  }
  let candidate = Math.max(page.houseSettings.startNumber, page.houseSettings.nextNumber);
  while (used.has(candidate)) {
    candidate += 1;
  }
  return candidate;
}

export function countHouses(page: MapPage): number {
  let count = 0;
  for (const obj of page.objects) {
    if (obj.type === 'house') count += 1;
  }
  return count;
}

export function countSchoolsAndMadarsas(page: MapPage): number {
  let count = 0;
  for (const obj of page.objects) {
    if (
      obj.type === 'symbol' &&
      (obj.symbolKind === 'school' || obj.symbolKind === 'madarsa')
    ) {
      count += 1;
    }
  }
  return count;
}

function finalizeLastHouseOnTabLeave(page: MapPage): MapPage {
  const houses: HouseObject[] = [];
  for (const obj of page.objects) {
    if (obj.type === 'house') houses.push(obj);
  }
  if (houses.length < 2) return page;

  let lastHouse = houses[0];
  for (let i = 1; i < houses.length; i += 1) {
    if (houses[i].houseNumber >= lastHouse.houseNumber) {
      lastHouse = houses[i];
    }
  }

  let changed = false;
  const nextObjects = page.objects.map((obj) => {
    if (obj.type !== 'house') return obj;
    if (obj.id === lastHouse.id) {
      if (obj.status === 'normal') {
        changed = true;
        return {
          ...obj,
          status: 'end' as const,
          size: getHouseSizeForStatus('end', obj.size, page.houseSettings.size),
        };
      }
      return obj;
    }
    if (obj.status === 'end') {
      changed = true;
      return {
        ...obj,
        status: 'normal' as const,
        size: getHouseSizeForStatus('normal', obj.size, page.houseSettings.size),
      };
    }
    return obj;
  });

  return changed ? { ...page, objects: nextObjects } : page;
}

interface HistoryBucket {
  past: MapObject[][];
  future: MapObject[][];
}

interface EditorState {
  project: RouteMapProject;
  hydrated: boolean;
  saving: boolean;
  lastSavedAt: number | null;
  toastMessage: string | null;

  // Tool & UI state
  toolMode: ToolMode;
  activeLineKind: LineKind;
  activeSymbolKind: SymbolKind;
  activeSymbolSize: number;
  activeShapeKind: ShapeKind;
  housePlacementMode: HousePlacementMode;
  textSettings: TextSettings;
  lineSettings: LineSettings;
  shapeSettings: ShapeSettings;

  // Selection & editing
  selectedIds: string[];
  editingTextId: string | null;
  editingTemplateField: ActiveTemplateEdit | null;
  editingLegendSlot: number | null;
  contextMenu: ContextMenuState;
  clipboard: MapObject[];

  // View state
  zoom: number;
  panX: number;
  panY: number;
  showGrid: boolean;
  snapToGrid: boolean;
  snapToStreet: boolean;
  groupSelectMode: boolean;
  showSettlementCountsOnMap: boolean;
  templateUnlocked: boolean;
  resizeHandlesEnabled: boolean;
  activeSidebarTab: 'tools' | 'layers' | null;

  // History per page
  history: Record<string, HistoryBucket>;

  // Actions
  hydrate: () => Promise<void>;
  saveNow: () => Promise<void>;
  showToast: (msg: string) => void;
  clearToast: () => void;

  setToolMode: (mode: ToolMode) => void;
  setActiveLineKind: (kind: LineKind) => void;
  setActiveSymbolKind: (kind: SymbolKind) => void;
  setActiveSymbolSize: (size: number) => void;
  setActiveShapeKind: (kind: ShapeKind) => void;
  setHousePlacementMode: (mode: HousePlacementMode) => void;
  updateTextSettings: (patch: Partial<TextSettings>) => void;
  updateLineSettings: (patch: Partial<LineSettings>) => void;
  updateShapeSettings: (patch: Partial<ShapeSettings>) => void;
  updateHouseSettings: (patch: Partial<HouseSettings>) => void;

  setSelectedIds: (ids: string[]) => void;
  setEditingTextId: (id: string | null) => void;
  setEditingTemplateField: (edit: ActiveTemplateEdit | null) => void;
  setEditingLegendSlot: (slotIndex: number | null) => void;
  setContextMenu: (menu: ContextMenuState) => void;
  closeContextMenu: () => void;

  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;
  toggleGrid: () => void;
  toggleSnapToGrid: () => void;
  toggleSnapToStreet: () => void;
  toggleGroupSelectMode: () => void;
  toggleShowSettlementCountsOnMap: () => void;
  toggleTemplateUnlocked: () => void;
  toggleResizeHandles: () => void;
  setResizeHandlesEnabled: (enabled: boolean) => void;
  setActiveSidebarTab: (tab: 'tools' | 'layers' | null) => void;

  // History helpers
  pushHistorySnapshot: (pageId?: string) => void;
  undo: () => void;
  redo: () => void;

  // Page management
  setActivePage: (pageId: string) => void;
  addPage: (orientation?: PageOrientation) => void;
  setPageOrientation: (pageId: string, orientation: PageOrientation) => void;
  renamePage: (pageId: string, name: string) => void;
  duplicatePage: (pageId: string) => void;
  deletePage: (pageId: string) => void;
  setProjectTitle: (title: string) => void;
  createNewProject: () => void;
  importProject: (project: RouteMapProject) => void;

  // Template fields
  updateTemplateField: (
    field: keyof TemplateFields,
    value: string,
    scope?: 'page' | 'all'
  ) => void;
  updateTemplateOffset: (key: keyof TemplateOffsets, x: number, y: number) => void;
  resetTemplateOffsets: () => void;
  replaceLegendItem: (slotIndex: number, nextItem: LegendItem, scope?: 'page' | 'all') => void;
  resetLegendItems: (scope?: 'page' | 'all') => void;

  // Background trace image (per page, excluded from exports)
  setTraceImage: (trace: TraceImage | undefined) => void;
  updateTraceImage: (patch: Partial<TraceImage>) => void;

  // Object operations
  addHouseAt: (x: number, y: number) => HouseObject;
  addHousesBatchAt: (
    points: Array<{ x: number; y: number }>,
    recordHistory?: boolean
  ) => HouseObject[];
  addObject: (obj: MapObject, recordHistory?: boolean) => void;
  updateObject: (id: string, patch: Partial<MapObject>, recordHistory?: boolean) => void;
  updateObjectsBatch: (
    updates: Array<{ id: string; patch: Partial<MapObject> }>,
    recordHistory?: boolean
  ) => void;
  setHouseStatus: (id: string, status: HouseStatus) => void;
  renumberAllHouses: () => void;
  reverseRoute: (pageId?: string) => void;
  deleteSelected: () => void;
  deleteById: (id: string) => void;
  eraseObjectById: (id: string, recordHistory?: boolean) => boolean;
  duplicateSelected: () => void;
  duplicateById: (id: string) => void;
  copySelected: () => void;
  pasteClipboard: () => void;
  bringForward: (id?: string) => void;
  sendBackward: (id?: string) => void;
  bringToFront: (id?: string) => void;
  sendToBack: (id?: string) => void;
  toggleObjectLock: (id: string) => void;
  toggleObjectVisible: (id: string) => void;
  reorderObject: (id: string, direction: 'up' | 'down') => void;
  toggleLayerGroupVisible: (groupId: LayerGroupId) => void;
  toggleLayerGroupLock: (groupId: LayerGroupId) => void;
  moveLayerGroup: (groupId: LayerGroupId, direction: 'up' | 'down') => void;
  importSvgPage: (page: MapPage, asNewPage?: boolean) => void;
}

let saveTimer: number | null = null;
let toastTimer: number | null = null;

function scheduleSave(getState: () => EditorState) {
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
  }
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    void getState().saveNow();
  }, 600);
}

function getActivePage(project: RouteMapProject): MapPage {
  return project.pages.find((p) => p.id === project.activePageId) || project.pages[0];
}

export const useEditorStore = create<EditorState>((set, get) => ({
  project: createInitialProject(),
  hydrated: false,
  saving: false,
  lastSavedAt: null,
  toastMessage: null,

  toolMode: 'SELECT',
  activeLineKind: 'road',
  activeSymbolKind: 'mosque',
  activeSymbolSize: SYMBOL_LIBRARY.find((m) => m.kind === 'mosque')?.defaultSize ?? 26,
  activeShapeKind: 'polygon',
  housePlacementMode: 'swipe',

  textSettings: {
    fontSize: 15,
    fontFamily: LATIN_FONT,
    fontStyle: 'bold',
    fill: '#111827',
    direction: 'ltr',
    language: 'en',
    align: 'left',
    showBackground: false,
    backgroundColor: '#ffffff',
  },

  lineSettings: {
    kind: 'road',
    stroke: LINE_PRESETS.road.stroke,
    strokeWidth: LINE_PRESETS.road.strokeWidth,
    lineStyle: LINE_PRESETS.road.lineStyle,
    tension: 0,
    arrowStart: LINE_PRESETS.road.arrowStart,
    arrowEnd: LINE_PRESETS.road.arrowEnd,
  },

  shapeSettings: {
    kind: 'polygon',
    fill: '#f5cfa6',
    stroke: '#d99a5e',
    strokeWidth: 1.5,
    opacity: 0.45,
  },

  selectedIds: [],
  editingTextId: null,
  editingTemplateField: null,
  editingLegendSlot: null,
  contextMenu: { visible: false, screenX: 0, screenY: 0, targetId: null },
  clipboard: [],

  zoom: 1,
  panX: 0,
  panY: 0,
  showGrid: true,
  snapToGrid: false,
  snapToStreet: true,
  groupSelectMode: false,
  showSettlementCountsOnMap: false,
  templateUnlocked: false,
  resizeHandlesEnabled: false,
  activeSidebarTab: 'tools',

  history: {},

  hydrate: async () => {
    const saved = await loadProjectFromDb();
    if (saved) {
      set({
        project: saved,
        hydrated: true,
        lastSavedAt: saved.updatedAt,
        selectedIds: [],
        editingTextId: null,
      });
    } else {
      set({ hydrated: true });
    }
  },

  saveNow: async () => {
    const current = get().project;
    set({ saving: true });
    const updated: RouteMapProject = { ...current, updatedAt: Date.now() };
    await saveProjectToDb(updated);
    set({ project: updated, saving: false, lastSavedAt: updated.updatedAt });
  },

  showToast: (msg: string) => {
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    set({ toastMessage: msg });
    toastTimer = window.setTimeout(() => {
      set({ toastMessage: null });
      toastTimer = null;
    }, 2400);
  },

  clearToast: () => set({ toastMessage: null }),

  setToolMode: (mode) => {
    set((s) => {
      const leavingHouse = s.toolMode === 'HOUSE' && mode !== 'HOUSE';
      return {
        ...(leavingHouse
          ? {
              project: {
                ...s.project,
                pages: s.project.pages.map((p) =>
                  p.id === s.project.activePageId ? finalizeLastHouseOnTabLeave(p) : p
                ),
              },
            }
          : {}),
        toolMode: mode,
        editingTextId: null,
        groupSelectMode: mode === 'SELECT' ? s.groupSelectMode : false,
        contextMenu: { visible: false, screenX: 0, screenY: 0, targetId: null },
      };
    });
  },

  setHousePlacementMode: (mode) => set({ housePlacementMode: mode }),

  setActiveLineKind: (kind) => {
    const preset = LINE_PRESETS[kind];
    set((s) => {
      const leavingHouse = s.toolMode === 'HOUSE';
      return {
        ...(leavingHouse
          ? {
              project: {
                ...s.project,
                pages: s.project.pages.map((p) =>
                  p.id === s.project.activePageId ? finalizeLastHouseOnTabLeave(p) : p
                ),
              },
            }
          : {}),
        toolMode: 'LINE',
        activeLineKind: kind,
        lineSettings: {
          kind,
          stroke: preset.stroke,
          strokeWidth: preset.strokeWidth,
          lineStyle: preset.lineStyle,
          tension:
            kind === 'footprint'
              ? 0.15
              : kind === 'arrow_line'
                ? 0.3
                : 0,
          arrowStart: preset.arrowStart,
          arrowEnd: preset.arrowEnd,
        },
        editingTextId: null,
      };
    });
  },

  setActiveSymbolKind: (kind) => {
    const defaultSize = SYMBOL_LIBRARY.find((m) => m.kind === kind)?.defaultSize ?? 28;
    set((s) => {
      const leavingHouse = s.toolMode === 'HOUSE';
      return {
        ...(leavingHouse
          ? {
              project: {
                ...s.project,
                pages: s.project.pages.map((p) =>
                  p.id === s.project.activePageId ? finalizeLastHouseOnTabLeave(p) : p
                ),
              },
            }
          : {}),
        toolMode: 'SYMBOL',
        activeSymbolKind: kind,
        activeSymbolSize: defaultSize,
        editingTextId: null,
      };
    });
  },

  setActiveSymbolSize: (size) =>
    set({ activeSymbolSize: Math.min(180, Math.max(14, size)) }),

  setActiveShapeKind: (kind) => {
    const defaults =
      kind === 'polygon'
        ? { fill: '#f5cfa6', stroke: '#d99a5e', strokeWidth: 1.5, opacity: 0.45 }
        : kind === 'freehand'
          ? { fill: 'transparent', stroke: '#111827', strokeWidth: 2, opacity: 1 }
          : { fill: '#fef3c7', stroke: '#b87344', strokeWidth: 1.5, opacity: 0.6 };
    set((s) => {
      const leavingHouse = s.toolMode === 'HOUSE';
      return {
        ...(leavingHouse
          ? {
              project: {
                ...s.project,
                pages: s.project.pages.map((p) =>
                  p.id === s.project.activePageId ? finalizeLastHouseOnTabLeave(p) : p
                ),
              },
            }
          : {}),
        toolMode: 'SHAPE',
        activeShapeKind: kind,
        shapeSettings: {
          kind,
          ...defaults,
          stroke: deriveShapeStrokeColor(defaults.fill),
        },
        editingTextId: null,
      };
    });
  },

  updateTextSettings: (patch) =>
    set((s) => ({ textSettings: { ...s.textSettings, ...patch } })),

  updateLineSettings: (patch) =>
    set((s) => ({ lineSettings: { ...s.lineSettings, ...patch } })),

  updateShapeSettings: (patch) =>
    set((s) => ({
      shapeSettings: {
        ...s.shapeSettings,
        ...patch,
        ...(patch.fill !== undefined && patch.stroke === undefined
          ? { stroke: deriveShapeStrokeColor(patch.fill) }
          : {}),
      },
    })),

  updateHouseSettings: (patch) => {
    set((s) => {
      const pages = s.project.pages.map((p) => {
        if (p.id !== s.project.activePageId) return p;
        const nextHouseSettings = { ...p.houseSettings, ...patch };
        if (patch.startNumber !== undefined && patch.nextNumber === undefined) {
          nextHouseSettings.nextNumber = Math.max(1, patch.startNumber);
        }
        const nextPage: MapPage = { ...p, houseSettings: nextHouseSettings };
        if (patch.smartFootprint === true) {
          const reconciled = reconcileSmartFootprints(nextPage);
          return {
            ...nextPage,
            objects: reconciled.objects,
            suppressedFootprints: reconciled.suppressedFootprints,
          };
        }
        return nextPage;
      });
      return { project: { ...s.project, pages } };
    });
    scheduleSave(get);
  },

  setSelectedIds: (ids) => set({ selectedIds: ids }),
  setEditingTextId: (id) => set({ editingTextId: id }),
  setEditingTemplateField: (edit) => set({ editingTemplateField: edit }),
  setEditingLegendSlot: (slotIndex) => set({ editingLegendSlot: slotIndex }),
  setContextMenu: (menu) => set({ contextMenu: menu }),
  closeContextMenu: () =>
    set({ contextMenu: { visible: false, screenX: 0, screenY: 0, targetId: null } }),

  setZoom: (zoom) => set({ zoom: Math.min(4, Math.max(0.25, zoom)) }),
  setPan: (panX, panY) => set({ panX, panY }),
  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
  toggleSnapToGrid: () => set((s) => ({ snapToGrid: !s.snapToGrid })),
  toggleSnapToStreet: () =>
    set((s) => {
      const next = !s.snapToStreet;
      get().showToast(next ? 'Snap to Street ON' : 'Snap to Street OFF');
      return { snapToStreet: next };
    }),
  toggleGroupSelectMode: () =>
    set((s) => {
      const next = !s.groupSelectMode;
      get().showToast(next ? 'Group Select ON · Drag box or tap items' : 'Group Select OFF');
      return {
        groupSelectMode: next,
        toolMode: next ? 'SELECT' : s.toolMode,
        editingTextId: null,
      };
    }),
  toggleShowSettlementCountsOnMap: () =>
    set((s) => ({ showSettlementCountsOnMap: !s.showSettlementCountsOnMap })),
  toggleTemplateUnlocked: () =>
    set((s) => ({
      templateUnlocked: !s.templateUnlocked,
      editingLegendSlot: s.templateUnlocked ? null : s.editingLegendSlot,
    })),
  toggleResizeHandles: () =>
    set((s) => {
      const next = !s.resizeHandlesEnabled;
      get().showToast(next ? 'Resize Handles ON' : 'Resize Handles OFF');
      return { resizeHandlesEnabled: next };
    }),
  setResizeHandlesEnabled: (enabled) => set({ resizeHandlesEnabled: enabled }),
  setActiveSidebarTab: (tab) => set({ activeSidebarTab: tab }),

  pushHistorySnapshot: (pageId) => {
    const state = get();
    const pid = pageId || state.project.activePageId;
    const page = state.project.pages.find((p) => p.id === pid);
    if (!page) return;
    const bucket = state.history[pid] || { past: [], future: [] };
    const past = [...bucket.past, cloneObjects(page.objects)];
    if (past.length > MAX_HISTORY) past.shift();
    set({
      history: {
        ...state.history,
        [pid]: { past, future: [] },
      },
    });
  },

  undo: () => {
    const state = get();
    const pid = state.project.activePageId;
    const page = getActivePage(state.project);
    const bucket = state.history[pid];
    if (!bucket || bucket.past.length === 0) return;

    const previous = bucket.past[bucket.past.length - 1];
    const newPast = bucket.past.slice(0, -1);
    const newFuture = [cloneObjects(page.objects), ...bucket.future].slice(0, MAX_HISTORY);

    set({
      project: {
        ...state.project,
        pages: state.project.pages.map((p) => {
          if (p.id !== pid) return p;
          const nextNumber = computeSmallestUnusedHouseNumber(
            previous,
            p.houseSettings.startNumber
          );
          return {
            ...p,
            objects: previous,
            houseSettings: { ...p.houseSettings, nextNumber },
          };
        }),
      },
      history: {
        ...state.history,
        [pid]: { past: newPast, future: newFuture },
      },
      selectedIds: [],
      editingTextId: null,
    });
    scheduleSave(get);
  },

  redo: () => {
    const state = get();
    const pid = state.project.activePageId;
    const page = getActivePage(state.project);
    const bucket = state.history[pid];
    if (!bucket || bucket.future.length === 0) return;

    const next = bucket.future[0];
    const newFuture = bucket.future.slice(1);
    const newPast = [...bucket.past, cloneObjects(page.objects)].slice(-MAX_HISTORY);

    set({
      project: {
        ...state.project,
        pages: state.project.pages.map((p) => {
          if (p.id !== pid) return p;
          const nextNumber = computeSmallestUnusedHouseNumber(
            next,
            p.houseSettings.startNumber
          );
          return {
            ...p,
            objects: next,
            houseSettings: { ...p.houseSettings, nextNumber },
          };
        }),
      },
      history: {
        ...state.history,
        [pid]: { past: newPast, future: newFuture },
      },
      selectedIds: [],
      editingTextId: null,
    });
    scheduleSave(get);
  },

  setActivePage: (pageId) => {
    set({
      project: { ...get().project, activePageId: pageId },
      selectedIds: [],
      editingTextId: null,
      editingTemplateField: null,
      editingLegendSlot: null,
      contextMenu: { visible: false, screenX: 0, screenY: 0, targetId: null },
    });
    scheduleSave(get);
  },

  addPage: (orientation = 'landscape') => {
    const state = get();
    const nextNum = state.project.pages.length + 1;
    const basePage =
      state.project.pages.find((p) => p.id === state.project.activePageId) ||
      state.project.pages[0];
    const newPage = createBlankPage(nextNum, `Page-${nextNum}`, orientation);
    if (basePage) {
      newPage.fields = {
        ...newPage.fields,
        uc: basePage.fields.uc,
        villageName: basePage.fields.villageName,
        aic: basePage.fields.aic,
        aicNo: basePage.fields.aicNo || '',
        teamNo: basePage.fields.teamNo,
      };
      if (basePage.legendItems) {
        newPage.legendItems = basePage.legendItems.map((it) => ({ ...it }));
      }
    }
    set({
      project: {
        ...state.project,
        pages: [...state.project.pages, newPage],
        activePageId: newPage.id,
        updatedAt: Date.now(),
      },
      selectedIds: [],
      editingTextId: null,
      editingTemplateField: null,
      editingLegendSlot: null,
    });
    scheduleSave(get);
    get().showToast(
      `Created ${newPage.name} (${orientation === 'portrait' ? 'Portrait' : 'Landscape'})`
    );
  },

  setPageOrientation: (pageId, orientation) => {
    const state = get();
    const target = state.project.pages.find((p) => p.id === pageId);
    if (!target) return;
    const prevOrient = getPageOrientation(target);
    if (prevOrient === orientation) return;

    state.pushHistorySnapshot(pageId);
    const oldLayout = getPageLayout(prevOrient);
    const newLayout = getPageLayout(orientation);
    const fittedObjects = fitObjectsIntoDrawArea(
      target.objects,
      oldLayout.drawArea,
      newLayout.drawArea
    );
    const nextTrace = target.traceImage
      ? {
          ...target.traceImage,
          x:
            newLayout.drawArea.x +
            newLayout.drawArea.width / 2 +
            (target.traceImage.x - (oldLayout.drawArea.x + oldLayout.drawArea.width / 2)),
          y:
            newLayout.drawArea.y +
            newLayout.drawArea.height / 2 +
            (target.traceImage.y - (oldLayout.drawArea.y + oldLayout.drawArea.height / 2)),
        }
      : undefined;

    const updatedBase: MapPage = {
      ...target,
      orientation,
      templateOffsets: undefined,
      objects: fittedObjects,
      traceImage: nextTrace,
    };
    const nextPage: MapPage = isSmartFootprintEnabled(updatedBase)
      ? (() => {
          const reconciled = reconcileSmartFootprints(updatedBase);
          return {
            ...updatedBase,
            objects: reconciled.objects,
            suppressedFootprints: reconciled.suppressedFootprints,
          };
        })()
      : updatedBase;

    set({
      project: {
        ...state.project,
        pages: state.project.pages.map((p) => (p.id === pageId ? nextPage : p)),
        updatedAt: Date.now(),
      },
      selectedIds: [],
      editingTemplateField: null,
    });
    scheduleSave(get);
    get().showToast(
      `${target.name}: A4 ${orientation === 'portrait' ? 'Portrait' : 'Landscape'}`
    );
  },

  renamePage: (pageId, name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) => (p.id === pageId ? { ...p, name: trimmed } : p)),
      },
    }));
    scheduleSave(get);
  },

  duplicatePage: (pageId) => {
    const state = get();
    const src = state.project.pages.find((p) => p.id === pageId);
    if (!src) return;
    const copy: MapPage = {
      id: generateId('page'),
      name: `${src.name} Copy`,
      orientation: getPageOrientation(src),
      fields: { ...src.fields },
      houseSettings: { ...src.houseSettings },
      objects: cloneObjects(src.objects).map((o) => ({ ...o, id: generateId(o.type) })),
      templateOffsets: src.templateOffsets ? JSON.parse(JSON.stringify(src.templateOffsets)) : undefined,
      legendItems: src.legendItems ? src.legendItems.map((it) => ({ ...it })) : undefined,
    };
    const idx = state.project.pages.findIndex((p) => p.id === pageId);
    const pages = [...state.project.pages];
    pages.splice(idx + 1, 0, copy);
    set({
      project: { ...state.project, pages, activePageId: copy.id },
      selectedIds: [],
      editingTextId: null,
    });
    scheduleSave(get);
    get().showToast(`Duplicated ${src.name}`);
  },

  deletePage: (pageId) => {
    const state = get();
    if (state.project.pages.length <= 1) {
      get().showToast('Cannot delete the last page');
      return;
    }
    const pages = state.project.pages.filter((p) => p.id !== pageId);
    const activePageId =
      state.project.activePageId === pageId ? pages[0].id : state.project.activePageId;
    const nextHistory = { ...state.history };
    delete nextHistory[pageId];
    set({
      project: { ...state.project, pages, activePageId },
      history: nextHistory,
      selectedIds: [],
      editingTextId: null,
    });
    scheduleSave(get);
    get().showToast('Page deleted');
  },

  setProjectTitle: (title) => {
    set((s) => ({ project: { ...s.project, title } }));
    scheduleSave(get);
  },

  createNewProject: () => {
    const proj = createBlankProject();
    set({
      project: proj,
      history: {},
      selectedIds: [],
      editingTextId: null,
      editingTemplateField: null,
      editingLegendSlot: null,
    });
    scheduleSave(get);
    get().showToast('New blank project created');
  },

  importProject: (project) => {
    const validActive = project.pages.some((p) => p.id === project.activePageId)
      ? project.activePageId
      : project.pages[0].id;
    set({
      project: { ...project, activePageId: validActive },
      history: {},
      selectedIds: [],
      editingTextId: null,
      editingTemplateField: null,
      editingLegendSlot: null,
    });
    scheduleSave(get);
    get().showToast(`Imported "${project.title}"`);
  },

  updateTemplateField: (field, value, scope) => {
    const syncAll =
      scope === 'all'
        ? true
        : scope === 'page'
        ? false
        : SHARED_TEMPLATE_FIELDS.has(field);
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) => {
          if (!syncAll && p.id !== s.project.activePageId) return p;
          const nextFields = { ...p.fields, [field]: value };
          const nextObjects =
            field === 'cvsLabel' || field === 'endHouseLabel'
              ? p.objects.map((o) =>
                  o.type === 'symbol' && o.symbolKind === 'cvs'
                    ? { ...o, label: getAutoCvsLabel(nextFields) }
                    : o
                )
              : p.objects;
          return { ...p, fields: nextFields, objects: nextObjects };
        }),
      },
    }));
    scheduleSave(get);
  },

  updateTemplateOffset: (key, x, y) => {
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) =>
          p.id === s.project.activePageId
            ? {
                ...p,
                templateOffsets: {
                  ...p.templateOffsets,
                  [key]: { x, y },
                },
              }
            : p
        ),
      },
    }));
    scheduleSave(get);
  },

  replaceLegendItem: (slotIndex, nextItem, scope = 'all') => {
    if (slotIndex < 0 || slotIndex >= LEGEND_ITEMS.length) return;
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) => {
          if (scope !== 'all' && p.id !== s.project.activePageId) return p;
          const base = getPageLegendItems(p.legendItems).map((it) => ({ ...it }));
          base[slotIndex] = { ...nextItem };
          return { ...p, legendItems: base };
        }),
      },
      editingLegendSlot: null,
    }));
    scheduleSave(get);
  },

  resetLegendItems: (scope = 'all') => {
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) =>
          scope === 'all' || p.id === s.project.activePageId
            ? { ...p, legendItems: undefined }
            : p
        ),
      },
      editingLegendSlot: null,
    }));
    scheduleSave(get);
  },

  setTraceImage: (trace) => {
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) =>
          p.id === s.project.activePageId ? { ...p, traceImage: trace } : p
        ),
      },
    }));
    scheduleSave(get);
  },

  updateTraceImage: (patch) => {
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) =>
          p.id === s.project.activePageId && p.traceImage
            ? { ...p, traceImage: { ...p.traceImage, ...patch } }
            : p
        ),
      },
    }));
    scheduleSave(get);
  },

  resetTemplateOffsets: () => {
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) =>
          p.id === s.project.activePageId ? { ...p, templateOffsets: undefined } : p
        ),
      },
    }));
    scheduleSave(get);
    get().showToast('Template layout reset');
  },

  addHouseAt: (x, y) => {
    const state = get();
    const page = getActivePage(state.project);
    const snapped = state.snapToStreet
      ? snapPointToNearestStreet(x, y, page.houseSettings.size, page.objects)
      : { x, y, snapped: false };
    state.pushHistorySnapshot(page.id);
    const num = computeNextHouseNumber(page);
    const status: HouseStatus = num === 1 ? 'start' : 'normal';
    const house: HouseObject = {
      id: generateId('house'),
      type: 'house',
      x: snapped.x,
      y: snapped.y,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      opacity: 1,
      visible: true,
      locked: false,
      houseNumber: num,
      status,
      size: getHouseSizeForStatus(status, page.houseSettings.size, page.houseSettings.size),
      numberFontSize: page.houseSettings.numberFontSize,
      numberPosition: 'inside',
      strokeColor: '#b87344',
      fillColor: '#fff8f1',
    };
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) => {
          if (p.id !== s.project.activePageId) return p;
          const cleanedObjects = p.objects.map((o) =>
            o.type === 'house' && o.status === 'end'
              ? {
                  ...o,
                  status: 'normal' as const,
                  size: getHouseSizeForStatus('normal', o.size, p.houseSettings.size),
                }
              : o
          );
          const nextPage: MapPage = {
            ...p,
            objects: [...cleanedObjects, house],
            houseSettings: { ...p.houseSettings, nextNumber: num + 1 },
          };
          if (isSmartFootprintEnabled(nextPage)) {
            const reconciled = reconcileSmartFootprints(nextPage);
            return {
              ...nextPage,
              objects: reconciled.objects,
              suppressedFootprints: reconciled.suppressedFootprints,
            };
          }
          return nextPage;
        }),
      },
    }));
    scheduleSave(get);
    return house;
  },

  addHousesBatchAt: (points, recordHistory = true) => {
    if (points.length === 0) return [];
    const state = get();
    const page = getActivePage(state.project);
    if (recordHistory) state.pushHistorySnapshot(page.id);
    const used = new Set<number>();
    for (const obj of page.objects) {
      if (obj.type === 'house') used.add(obj.houseNumber);
    }
    let candidate = Math.max(page.houseSettings.startNumber, page.houseSettings.nextNumber);
    const created: HouseObject[] = points.map((pt) => {
      while (used.has(candidate)) {
        candidate += 1;
      }
      const num = candidate;
      used.add(num);
      candidate += 1;
      const status: HouseStatus = num === 1 ? 'start' : 'normal';
      return {
        id: generateId('house'),
        type: 'house',
        x: Math.round(pt.x),
        y: Math.round(pt.y),
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity: 1,
        visible: true,
        locked: false,
        houseNumber: num,
        status,
        size: getHouseSizeForStatus(status, page.houseSettings.size, page.houseSettings.size),
        numberFontSize: page.houseSettings.numberFontSize,
        numberPosition: 'inside',
        strokeColor: '#b87344',
        fillColor: '#fff8f1',
      };
    });
    while (used.has(candidate)) {
      candidate += 1;
    }
    const nextNumber = candidate;
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) => {
          if (p.id !== s.project.activePageId) return p;
          const cleanedObjects = p.objects.map((o) =>
            o.type === 'house' && o.status === 'end'
              ? {
                  ...o,
                  status: 'normal' as const,
                  size: getHouseSizeForStatus('normal', o.size, p.houseSettings.size),
                }
              : o
          );
          const nextPage: MapPage = {
            ...p,
            objects: [...cleanedObjects, ...created],
            houseSettings: { ...p.houseSettings, nextNumber },
          };
          if (isSmartFootprintEnabled(nextPage)) {
            const reconciled = reconcileSmartFootprints(nextPage);
            return {
              ...nextPage,
              objects: reconciled.objects,
              suppressedFootprints: reconciled.suppressedFootprints,
            };
          }
          return nextPage;
        }),
      },
    }));
    scheduleSave(get);
    return created;
  },

  addObject: (obj, recordHistory = true) => {
    const state = get();
    const activePage = getActivePage(state.project);
    if (obj.type === 'symbol') {
      const uniqueName = UNIQUE_PAGE_SYMBOLS[obj.symbolKind];
      if (
        uniqueName &&
        activePage.objects.some((o) => o.type === 'symbol' && o.symbolKind === obj.symbolKind)
      ) {
        state.showToast(`Only 1 ${uniqueName} allowed per page`);
        return;
      }
    }
    const nextObj =
      obj.type === 'symbol' && obj.symbolKind === 'cvs'
        ? { ...obj, label: getAutoCvsLabel(activePage.fields) }
        : obj;
    if (recordHistory) state.pushHistorySnapshot();
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) =>
          p.id === s.project.activePageId ? { ...p, objects: [...p.objects, nextObj] } : p
        ),
      },
    }));
    scheduleSave(get);
  },

  updateObject: (id, patch, recordHistory = false) => {
    const state = get();
    if (recordHistory) state.pushHistorySnapshot();
    const geomKeys = ['x', 'y', 'points', 'rotation', 'scaleX', 'scaleY'];
    const houseTriggerKeys = ['x', 'y', 'size', 'houseNumber'];
    const hasGeomChange = geomKeys.some((k) => k in patch);
    const hasHouseTriggerChange = houseTriggerKeys.some((k) => k in patch);

    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) => {
          if (p.id !== s.project.activePageId) return p;
          let movedHouse = false;
          const nextObjects = p.objects.map((o) => {
            if (o.id !== id) return o;
            if (o.type === 'house' && hasHouseTriggerChange) {
              movedHouse = true;
            }
            const extraPatch =
              isSmartFootprintLine(o) && hasGeomChange && !('userAdjusted' in patch)
                ? { userAdjusted: true }
                : {};
            return { ...o, ...patch, ...extraPatch } as MapObject;
          });
          const nextPage: MapPage = { ...p, objects: nextObjects };
          if (movedHouse && isSmartFootprintEnabled(nextPage)) {
            const reconciled = reconcileSmartFootprints(nextPage, new Set([id]));
            return {
              ...nextPage,
              objects: reconciled.objects,
              suppressedFootprints: reconciled.suppressedFootprints,
            };
          }
          return nextPage;
        }),
      },
    }));
    scheduleSave(get);
  },

  updateObjectsBatch: (updates, recordHistory = false) => {
    const state = get();
    if (recordHistory) state.pushHistorySnapshot();
    const map = new Map(updates.map((u) => [u.id, u.patch]));
    const houseTriggerKeys = ['x', 'y', 'size', 'houseNumber'];
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) => {
          if (p.id !== s.project.activePageId) return p;
          const movedHouseIds = new Set<string>();
          const nextObjects = p.objects.map((o) => {
            const patch = map.get(o.id);
            if (!patch) return o;
            if (o.type === 'house' && houseTriggerKeys.some((k) => k in patch)) {
              movedHouseIds.add(o.id);
            }
            return { ...o, ...patch } as MapObject;
          });
          const nextPage: MapPage = { ...p, objects: nextObjects };
          if (movedHouseIds.size > 0 && isSmartFootprintEnabled(nextPage)) {
            const reconciled = reconcileSmartFootprints(nextPage, movedHouseIds);
            return {
              ...nextPage,
              objects: reconciled.objects,
              suppressedFootprints: reconciled.suppressedFootprints,
            };
          }
          return nextPage;
        }),
      },
    }));
    scheduleSave(get);
  },

  setHouseStatus: (id, status) => {
    const state = get();
    const page = getActivePage(state.project);
    const target = page.objects.find((o) => o.id === id);
    if (!target || target.type !== 'house') {
      state.updateObject(id, { status }, true);
      return;
    }
    const nextSize = getHouseSizeForStatus(status, target.size, page.houseSettings.size);
    state.updateObject(id, { status, size: nextSize }, true);
  },

  renumberAllHouses: () => {
    const state = get();
    const page = getActivePage(state.project);
    const houses = page.objects.filter((o): o is HouseObject => o.type === 'house');
    if (houses.length === 0) return;

    state.pushHistorySnapshot(page.id);
    const sorted = [...houses].sort((a, b) => a.houseNumber - b.houseNumber);
    const numberMap = new Map<string, number>();
    let current = Math.max(1, page.houseSettings.startNumber);
    for (const h of sorted) {
      numberMap.set(h.id, current);
      current += 1;
    }
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) => {
          if (p.id !== s.project.activePageId) return p;
          const nextPage: MapPage = {
            ...p,
            houseSettings: { ...p.houseSettings, nextNumber: current },
            objects: p.objects.map((o) => {
              if (o.type === 'house' && numberMap.has(o.id)) {
                const newNum = numberMap.get(o.id)!;
                const nextStatus =
                  newNum === 1 && o.status === 'normal' ? 'start' : o.status;
                return {
                  ...o,
                  houseNumber: newNum,
                  status: nextStatus,
                  size: getHouseSizeForStatus(nextStatus, o.size, p.houseSettings.size),
                };
              }
              return o;
            }),
          };
          if (isSmartFootprintEnabled(nextPage)) {
            const allHouseIds = new Set(numberMap.keys());
            const reconciled = reconcileSmartFootprints(nextPage, allHouseIds);
            return {
              ...nextPage,
              objects: reconciled.objects,
              suppressedFootprints: reconciled.suppressedFootprints,
            };
          }
          return nextPage;
        }),
      },
    }));
    scheduleSave(get);
    get().showToast(`Renumbered ${sorted.length} houses (${page.houseSettings.startNumber}–${current - 1})`);
  },

  reverseRoute: (pageId) => {
    const state = get();
    const pid = pageId || state.project.activePageId;
    const page = state.project.pages.find((p) => p.id === pid);
    if (!page) return;
    const houses = page.objects.filter((o): o is HouseObject => o.type === 'house');
    if (houses.length < 2) {
      get().showToast('Need at least 2 houses to reverse route');
      return;
    }

    state.pushHistorySnapshot(pid);
    const sorted = [...houses].sort((a, b) => a.houseNumber - b.houseNumber);
    const nums = sorted.map((h) => h.houseNumber);
    const reversedMap = new Map<string, number>();
    for (let i = 0; i < sorted.length; i += 1) {
      reversedMap.set(sorted[i].id, nums[sorted.length - 1 - i]);
    }

    const maxNum = Math.max(...nums);
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) => {
          if (p.id !== pid) return p;
          const nextObjects = p.objects.map((o) => {
            if (o.type === 'house' && reversedMap.has(o.id)) {
              const nextNum = reversedMap.get(o.id)!;
              const nextStatus: HouseStatus =
                o.status === 'start'
                  ? 'end'
                  : o.status === 'end'
                    ? 'start'
                    : o.status;
              return {
                ...o,
                houseNumber: nextNum,
                status: nextStatus,
                size: getHouseSizeForStatus(nextStatus, o.size, p.houseSettings.size),
              };
            }
            return o;
          });
          // Drop stale auto smart-footprint arrows before reconciling so arrows flip direction cleanly
          const strippedObjects = nextObjects.filter((o) => !isSmartFootprintLine(o));
          const nextPage: MapPage = {
            ...p,
            objects: strippedObjects,
            suppressedFootprints: [],
            houseSettings: { ...p.houseSettings, nextNumber: maxNum + 1 },
          };
          if (isSmartFootprintEnabled(nextPage)) {
            const reconciled = reconcileSmartFootprints(nextPage);
            return {
              ...nextPage,
              objects: reconciled.objects,
              suppressedFootprints: reconciled.suppressedFootprints,
            };
          }
          return nextPage;
        }),
      },
    }));
    scheduleSave(get);
    get().showToast(`Route reversed (${sorted.length} houses)`);
  },

  deleteSelected: () => {
    const state = get();
    if (state.selectedIds.length === 0) return;
    const idSet = new Set(state.selectedIds);
    state.pushHistorySnapshot();
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) => {
          if (p.id !== s.project.activePageId) return p;
          const extraSuppressed: string[] = [];
          let deletedHouse = false;
          const remaining = p.objects.filter((o) => {
            if (!idSet.has(o.id) || o.locked) return true;
            if (isSmartFootprintLine(o) && o.fromHouseId && o.toHouseId) {
              extraSuppressed.push(footprintPairKey(o.fromHouseId, o.toHouseId));
            }
            if (o.type === 'house') deletedHouse = true;
            return false;
          });
          const nextSuppressed =
            extraSuppressed.length > 0
              ? Array.from(new Set([...(p.suppressedFootprints || []), ...extraSuppressed]))
              : p.suppressedFootprints;
          const nextHouseSettings = deletedHouse
            ? {
                ...p.houseSettings,
                nextNumber: computeSmallestUnusedHouseNumber(
                  remaining,
                  p.houseSettings.startNumber
                ),
              }
            : p.houseSettings;
          const nextPage: MapPage = {
            ...p,
            objects: remaining,
            houseSettings: nextHouseSettings,
            suppressedFootprints: nextSuppressed,
          };
          if (deletedHouse && isSmartFootprintEnabled(nextPage)) {
            const reconciled = reconcileSmartFootprints(nextPage);
            return {
              ...nextPage,
              objects: reconciled.objects,
              suppressedFootprints: reconciled.suppressedFootprints,
            };
          }
          return nextPage;
        }),
      },
      selectedIds: [],
      editingTextId: null,
    }));
    scheduleSave(get);
  },

  deleteById: (id) => {
    const state = get();
    state.pushHistorySnapshot();
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) => {
          if (p.id !== s.project.activePageId) return p;
          const target = p.objects.find((o) => o.id === id);
          const extraSuppressed =
            target && isSmartFootprintLine(target) && target.fromHouseId && target.toHouseId
              ? [footprintPairKey(target.fromHouseId, target.toHouseId)]
              : [];
          const nextSuppressed =
            extraSuppressed.length > 0
              ? Array.from(new Set([...(p.suppressedFootprints || []), ...extraSuppressed]))
              : p.suppressedFootprints;
          const remaining = p.objects.filter((o) => o.id !== id);
          const nextHouseSettings =
            target?.type === 'house'
              ? {
                  ...p.houseSettings,
                  nextNumber: computeSmallestUnusedHouseNumber(
                    remaining,
                    p.houseSettings.startNumber
                  ),
                }
              : p.houseSettings;
          const nextPage: MapPage = {
            ...p,
            objects: remaining,
            houseSettings: nextHouseSettings,
            suppressedFootprints: nextSuppressed,
          };
          if (target?.type === 'house' && isSmartFootprintEnabled(nextPage)) {
            const reconciled = reconcileSmartFootprints(nextPage);
            return {
              ...nextPage,
              objects: reconciled.objects,
              suppressedFootprints: reconciled.suppressedFootprints,
            };
          }
          return nextPage;
        }),
      },
      selectedIds: state.selectedIds.filter((x) => x !== id),
      editingTextId: state.editingTextId === id ? null : state.editingTextId,
    }));
    scheduleSave(get);
  },

  eraseObjectById: (id, recordHistory = true) => {
    const state = get();
    const page = getActivePage(state.project);
    const target = page.objects.find((o) => o.id === id);
    if (!target) return false;
    const gState = getLayerGroupState(page, getObjectLayerGroup(target));
    if (!target.visible || target.locked || !gState.visible || gState.locked) {
      return false;
    }
    if (recordHistory) {
      state.pushHistorySnapshot();
    }
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) => {
          if (p.id !== s.project.activePageId) return p;
          const found = p.objects.find((o) => o.id === id);
          if (!found) return p;
          const extraSuppressed =
            isSmartFootprintLine(found) && found.fromHouseId && found.toHouseId
              ? [footprintPairKey(found.fromHouseId, found.toHouseId)]
              : [];
          const nextSuppressed =
            extraSuppressed.length > 0
              ? Array.from(new Set([...(p.suppressedFootprints || []), ...extraSuppressed]))
              : p.suppressedFootprints;
          const remaining = p.objects.filter((o) => o.id !== id);
          const nextHouseSettings =
            found.type === 'house'
              ? {
                  ...p.houseSettings,
                  nextNumber: computeSmallestUnusedHouseNumber(
                    remaining,
                    p.houseSettings.startNumber
                  ),
                }
              : p.houseSettings;
          const nextPage: MapPage = {
            ...p,
            objects: remaining,
            houseSettings: nextHouseSettings,
            suppressedFootprints: nextSuppressed,
          };
          if (found.type === 'house' && isSmartFootprintEnabled(nextPage)) {
            const reconciled = reconcileSmartFootprints(nextPage);
            return {
              ...nextPage,
              objects: reconciled.objects,
              suppressedFootprints: reconciled.suppressedFootprints,
            };
          }
          return nextPage;
        }),
      },
      selectedIds: s.selectedIds.filter((x) => x !== id),
      editingTextId: s.editingTextId === id ? null : s.editingTextId,
    }));
    scheduleSave(get);
    return true;
  },

  duplicateSelected: () => {
    const state = get();
    if (state.selectedIds.length === 0) return;
    const page = getActivePage(state.project);
    const idSet = new Set(state.selectedIds);
    const targets = page.objects.filter((o) => idSet.has(o.id));
    if (targets.length === 0) return;

    state.pushHistorySnapshot(page.id);
    const usedNumbers = new Set<number>(
      page.objects.filter((o): o is HouseObject => o.type === 'house').map((h) => h.houseNumber)
    );
    let maxNum = Math.max(
      page.houseSettings.startNumber - 1,
      ...Array.from(usedNumbers)
    );

    const existingUniqueKinds = new Set<string>(
      page.objects
        .filter((o): o is SymbolObject => o.type === 'symbol' && Boolean(UNIQUE_PAGE_SYMBOLS[o.symbolKind]))
        .map((o) => o.symbolKind)
    );
    const filteredTargets = targets.filter((orig) => {
      if (orig.type === 'symbol' && UNIQUE_PAGE_SYMBOLS[orig.symbolKind]) {
        if (existingUniqueKinds.has(orig.symbolKind)) return false;
        existingUniqueKinds.add(orig.symbolKind);
      }
      return true;
    });
    if (filteredTargets.length < targets.length) {
      state.showToast('Skipped duplicate CVS / TSC / Start / End House symbol');
    }
    if (filteredTargets.length === 0) return;

    const copies: MapObject[] = filteredTargets.map((orig) => {
      const cloned = JSON.parse(JSON.stringify(orig)) as MapObject;
      cloned.id = generateId(cloned.type);
      cloned.x += 18;
      cloned.y += 18;
      cloned.locked = false;
      if (cloned.type === 'house') {
        maxNum += 1;
        while (usedNumbers.has(maxNum)) maxNum += 1;
        cloned.houseNumber = maxNum;
        usedNumbers.add(maxNum);
      }
      return cloned;
    });

    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) =>
          p.id === s.project.activePageId
            ? {
                ...p,
                objects: [...p.objects, ...copies],
                houseSettings: {
                  ...p.houseSettings,
                  nextNumber: Math.max(p.houseSettings.nextNumber, maxNum + 1),
                },
              }
            : p
        ),
      },
      selectedIds: copies.map((c) => c.id),
    }));
    scheduleSave(get);
  },

  duplicateById: (id) => {
    set({ selectedIds: [id] });
    get().duplicateSelected();
  },

  copySelected: () => {
    const state = get();
    const page = getActivePage(state.project);
    const idSet = new Set(state.selectedIds);
    const items = page.objects.filter((o) => idSet.has(o.id));
    if (items.length > 0) {
      set({ clipboard: cloneObjects(items) });
      get().showToast(`Copied ${items.length} item${items.length > 1 ? 's' : ''}`);
    }
  },

  pasteClipboard: () => {
    const state = get();
    if (state.clipboard.length === 0) return;
    const page = getActivePage(state.project);
    state.pushHistorySnapshot(page.id);
    const usedNumbers = new Set<number>(
      page.objects.filter((o): o is HouseObject => o.type === 'house').map((h) => h.houseNumber)
    );
    let maxNum = Math.max(
      page.houseSettings.startNumber - 1,
      ...Array.from(usedNumbers)
    );

    const existingUniqueKinds = new Set<string>(
      page.objects
        .filter(
          (o): o is SymbolObject =>
            o.type === 'symbol' && Boolean(UNIQUE_PAGE_SYMBOLS[o.symbolKind])
        )
        .map((o) => o.symbolKind)
    );
    const filteredClipboard = state.clipboard.filter((orig) => {
      if (orig.type === 'symbol' && UNIQUE_PAGE_SYMBOLS[orig.symbolKind]) {
        if (existingUniqueKinds.has(orig.symbolKind)) return false;
        existingUniqueKinds.add(orig.symbolKind);
      }
      return true;
    });
    if (filteredClipboard.length < state.clipboard.length) {
      state.showToast('Skipped duplicate CVS / TSC / Start / End House symbol');
    }
    if (filteredClipboard.length === 0) return;

    const copies = cloneObjects(filteredClipboard).map((o) => {
      o.id = generateId(o.type);
      o.x += 22;
      o.y += 22;
      o.locked = false;
      if (o.type === 'house') {
        maxNum += 1;
        while (usedNumbers.has(maxNum)) maxNum += 1;
        o.houseNumber = maxNum;
        usedNumbers.add(maxNum);
      }
      return o;
    });

    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) =>
          p.id === s.project.activePageId
            ? {
                ...p,
                objects: [...p.objects, ...copies],
                houseSettings: {
                  ...p.houseSettings,
                  nextNumber: Math.max(p.houseSettings.nextNumber, maxNum + 1),
                },
              }
            : p
        ),
      },
      selectedIds: copies.map((c) => c.id),
    }));
    scheduleSave(get);
  },

  bringForward: (id) => {
    const state = get();
    const targetId = id || state.selectedIds[0];
    if (!targetId) return;
    const page = getActivePage(state.project);
    const idx = page.objects.findIndex((o) => o.id === targetId);
    if (idx === -1 || idx >= page.objects.length - 1) return;
    state.pushHistorySnapshot(page.id);
    const objects = [...page.objects];
    [objects[idx], objects[idx + 1]] = [objects[idx + 1], objects[idx]];
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) =>
          p.id === s.project.activePageId ? { ...p, objects } : p
        ),
      },
    }));
    scheduleSave(get);
  },

  sendBackward: (id) => {
    const state = get();
    const targetId = id || state.selectedIds[0];
    if (!targetId) return;
    const page = getActivePage(state.project);
    const idx = page.objects.findIndex((o) => o.id === targetId);
    if (idx <= 0) return;
    state.pushHistorySnapshot(page.id);
    const objects = [...page.objects];
    [objects[idx], objects[idx - 1]] = [objects[idx - 1], objects[idx]];
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) =>
          p.id === s.project.activePageId ? { ...p, objects } : p
        ),
      },
    }));
    scheduleSave(get);
  },

  bringToFront: (id) => {
    const state = get();
    const targetId = id || state.selectedIds[0];
    if (!targetId) return;
    const page = getActivePage(state.project);
    const idx = page.objects.findIndex((o) => o.id === targetId);
    if (idx === -1 || idx === page.objects.length - 1) return;
    state.pushHistorySnapshot(page.id);
    const objects = [...page.objects];
    const [item] = objects.splice(idx, 1);
    objects.push(item);
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) =>
          p.id === s.project.activePageId ? { ...p, objects } : p
        ),
      },
    }));
    scheduleSave(get);
  },

  sendToBack: (id) => {
    const state = get();
    const targetId = id || state.selectedIds[0];
    if (!targetId) return;
    const page = getActivePage(state.project);
    const idx = page.objects.findIndex((o) => o.id === targetId);
    if (idx <= 0) return;
    state.pushHistorySnapshot(page.id);
    const objects = [...page.objects];
    const [item] = objects.splice(idx, 1);
    objects.unshift(item);
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) =>
          p.id === s.project.activePageId ? { ...p, objects } : p
        ),
      },
    }));
    scheduleSave(get);
  },

  toggleObjectLock: (id) => {
    const page = getActivePage(get().project);
    const obj = page.objects.find((o) => o.id === id);
    if (!obj) return;
    get().updateObject(id, { locked: !obj.locked }, true);
  },

  toggleObjectVisible: (id) => {
    const page = getActivePage(get().project);
    const obj = page.objects.find((o) => o.id === id);
    if (!obj) return;
    get().updateObject(id, { visible: !obj.visible }, true);
  },

  reorderObject: (id, direction) => {
    if (direction === 'up') get().bringForward(id);
    else get().sendBackward(id);
  },

  toggleLayerGroupVisible: (groupId) => {
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) => {
          if (p.id !== s.project.activePageId) return p;
          const prev = getLayerGroupState(p, groupId);
          return {
            ...p,
            layerState: {
              ...p.layerState,
              [groupId]: { ...prev, visible: !prev.visible },
            },
          };
        }),
      },
    }));
    scheduleSave(get);
  },

  toggleLayerGroupLock: (groupId) => {
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) => {
          if (p.id !== s.project.activePageId) return p;
          const prev = getLayerGroupState(p, groupId);
          return {
            ...p,
            layerState: {
              ...p.layerState,
              [groupId]: { ...prev, locked: !prev.locked },
            },
          };
        }),
      },
    }));
    scheduleSave(get);
  },

  moveLayerGroup: (groupId, direction) => {
    set((s) => ({
      project: {
        ...s.project,
        pages: s.project.pages.map((p) => {
          if (p.id !== s.project.activePageId) return p;
          if (groupId === 'shapes') return p;
          const order = getPageLayerOrder(p);
          const idx = order.indexOf(groupId);
          if (idx === -1) return p;
          const targetIdx = direction === 'up' ? idx + 1 : idx - 1;
          if (targetIdx < 1 || targetIdx >= order.length) return p;
          const next = [...order];
          [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
          return { ...p, layerOrder: next };
        }),
      },
    }));
    scheduleSave(get);
  },

  importSvgPage: (page, asNewPage = true) => {
    const state = get();
    const newPage: MapPage = {
      ...page,
      id: generateId('page'),
      name: page.name || `Page-${state.project.pages.length + 1}`,
      layerOrder: page.layerOrder ? [...page.layerOrder] : [...DEFAULT_LAYER_ORDER],
      objects: page.objects.map((o) => ({ ...o, id: generateId(o.type) })),
    };

    if (asNewPage) {
      set({
        project: {
          ...state.project,
          pages: [...state.project.pages, newPage],
          activePageId: newPage.id,
          updatedAt: Date.now(),
        },
        selectedIds: [],
        editingTextId: null,
        editingTemplateField: null,
      });
    } else {
      state.pushHistorySnapshot();
      set({
        project: {
          ...state.project,
          pages: state.project.pages.map((p) =>
            p.id === state.project.activePageId
              ? {
                  ...newPage,
                  id: p.id,
                }
              : p
          ),
          updatedAt: Date.now(),
        },
        selectedIds: [],
        editingTextId: null,
        editingTemplateField: null,
      });
    }
    scheduleSave(get);
  },
}));

export { MAP_SWATCHES, SYMBOL_LIBRARY, computeNextHouseNumber };
export type { LineObject };

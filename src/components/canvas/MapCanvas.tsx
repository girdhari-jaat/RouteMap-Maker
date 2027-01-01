import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import Konva from 'konva';
import {
  Arrow,
  Circle,
  Ellipse,
  Group,
  Layer,
  Line,
  Rect,
  Stage,
  Text as KonvaText,
  Transformer,
} from 'react-konva';
import { Check, Minus, Plus, Undo2, X } from 'lucide-react';
import {
  DIRECTION_OPTIONS,
  GRID_SIZE,
  LATIN_FONT,
  SYMBOL_LIBRARY,
  UNIQUE_PAGE_SYMBOLS,
  UPRIGHT_RTL_FONT,
  getAutoCvsLabel,
  getDashArray,
  getPageLayout,
} from '../../constants/template';
import {
  LineObject,
  MapObject,
  MapPage,
  SelectionBox,
  ShapeObject,
  SymbolKind,
  SymbolObject,
  TemplateFields,
  TextObject,
} from '../../types/map';
import {
  computeDoubleArrowTracks,
  computeStartChevronPoints,
  isLinearSymbolLineKind,
} from '../../utils/linearSymbols';
import { LinearSymbolStroke } from './LinearSymbolStroke';
import {
  getLayerGroupState,
  getObjectLayerGroup,
  getOrderedObjectsForPage,
} from '../../constants/layers';
import {
  computeNextHouseNumber,
  countHouses,
  countSchoolsAndMadarsas,
  useEditorStore,
} from '../../store/useEditorStore';
import { generateId } from '../../utils/id';
import {
  computeSettlementCounts,
  findNonOverlappingTextPosition,
  shouldFlipSymbolLabelAbove,
  snapPointToNearestStreet,
} from '../../utils/mapTools';
import {
  RTL_SCRIPT_RE,
  applyCapitalizeWithCursor,
  capitalizeTextWords,
  resolveTextFontFamily,
} from '../../utils/text';
import { MasterTemplateLayer } from './MasterTemplateLayer';
import { MapObjectNode } from './MapObjectNode';
import { TraceImageNode } from './TraceImageNode';

export interface MapCanvasHandle {
  fitToScreen: () => void;
  exportPageDataUrl: (page: MapPage, pixelRatio?: number) => Promise<string | null>;
}

interface GuideLine {
  orientation: 'H' | 'V';
  pos: number;
}

interface AreaFillRect {
  x: number;
  y: number;
  width: number;
  height: number;
  fromRight: boolean;
  fromBottom: boolean;
  verticalFirst: boolean;
}

function computeAreaFillCapacity(
  width: number,
  height: number,
  houseSize: number
): number {
  const minCell = Math.max(16, Math.round(houseSize * 0.92));
  const outerPad = houseSize * 0.72;
  const cols = Math.max(1, Math.floor(Math.max(0, width - outerPad) / minCell) + 1);
  const rows = Math.max(1, Math.floor(Math.max(0, height - outerPad) / minCell) + 1);
  return Math.min(60, Math.max(1, cols * rows));
}

function computeAreaFillPresets(maxFit: number): number[] {
  if (maxFit <= 4) {
    return Array.from({ length: maxFit }, (_, i) => i + 1);
  }
  const set = new Set<number>();
  for (let k = 1; k <= 4; k += 1) {
    set.add(Math.max(1, Math.min(maxFit, Math.round((maxFit * k) / 4))));
  }
  set.add(maxFit);
  return Array.from(set).sort((a, b) => a - b);
}
const PROMPT_LABEL_SYMBOLS = new Set<SymbolKind>([
  'transit_point',
  'aic_point',
  'school',
  'health_facility',
  'settlement',
]);

function computeAreaFillHousePoints(
  box: AreaFillRect,
  count: number,
  houseSize: number,
  drawArea: { x: number; y: number; width: number; height: number }
): Array<{ x: number; y: number }> {
  if (count <= 0 || box.width <= 0 || box.height <= 0) return [];
  const pad = houseSize / 2;
  const drawMinX = drawArea.x + pad;
  const drawMaxX = drawArea.x + drawArea.width - pad;
  const drawMinY = drawArea.y + pad;
  const drawMaxY = drawArea.y + drawArea.height - pad;
  const clampPt = (x: number, y: number) => ({
    x: Math.max(drawMinX, Math.min(drawMaxX, x)),
    y: Math.max(drawMinY, Math.min(drawMaxY, y)),
  });

  if (count === 1) {
    return [clampPt(box.x + box.width / 2, box.y + box.height / 2)];
  }

  // Pick (cols, rows) that maximizes minimum cell spacing inside the box
  let bestCols = Math.max(1, Math.round(Math.sqrt((count * box.width) / box.height)));
  let bestScore = -Infinity;
  for (let c = 1; c <= count; c++) {
    const r = Math.ceil(count / c);
    const cw = box.width / c;
    const ch = box.height / r;
    const minCell = Math.min(cw, ch);
    const aspectPenalty = Math.abs(Math.log((cw / Math.max(1, ch))));
    const score = minCell - aspectPenalty * 2;
    if (score > bestScore) {
      bestScore = score;
      bestCols = c;
    }
  }

  const cols = bestCols;
  const rows = Math.ceil(count / cols);
  const innerPadX = Math.min(pad * 0.8, box.width * 0.08);
  const innerPadY = Math.min(pad * 0.8, box.height * 0.08);
  const usableW = Math.max(1, box.width - innerPadX * 2);
  const usableH = Math.max(1, box.height - innerPadY * 2);
  const stepX = cols > 1 ? usableW / (cols - 1) : 0;
  const stepY = rows > 1 ? usableH / (rows - 1) : 0;

  // Start from the corner where dragging began and flow continuously (alternating back on each next line)
  const pts: Array<{ x: number; y: number }> = [];
  const getColX = (stepIdx: number) => {
    const col = box.fromRight ? cols - 1 - stepIdx : stepIdx;
    return cols > 1 ? box.x + innerPadX + col * stepX : box.x + box.width / 2;
  };
  const getRowY = (stepIdx: number) => {
    const row = box.fromBottom ? rows - 1 - stepIdx : stepIdx;
    return rows > 1 ? box.y + innerPadY + row * stepY : box.y + box.height / 2;
  };

  if (box.verticalFirst) {
    for (let c = 0; c < cols && pts.length < count; c++) {
      const cx = getColX(c);
      const reverse = c % 2 === 1;
      for (let i = 0; i < rows && pts.length < count; i++) {
        const r = reverse ? rows - 1 - i : i;
        pts.push(clampPt(cx, getRowY(r)));
      }
    }
  } else {
    for (let r = 0; r < rows && pts.length < count; r++) {
      const cy = getRowY(r);
      const reverse = r % 2 === 1;
      for (let i = 0; i < cols && pts.length < count; i++) {
        const c = reverse ? cols - 1 - i : i;
        pts.push(clampPt(getColX(c), cy));
      }
    }
  }
  return pts;
}

export const MapCanvas = forwardRef<MapCanvasHandle>((_, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const exportStageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const textInputRef = useRef<HTMLTextAreaElement>(null);
  const symbolInputRef = useRef<HTMLInputElement>(null);
  const templateInputRef = useRef<HTMLInputElement>(null);

  const [viewportSize, setViewportSize] = useState({ width: 1000, height: 700 });
  const [exportPageState, setExportPageState] = useState<MapPage | null>(null);
  const [editingSymbolId, setEditingSymbolId] = useState<string | null>(null);

  // Active continuous drawing states (local for zero-lag preview)
  const [drawingLinePoints, setDrawingLinePoints] = useState<number[]>([]);
  const [hoverPoint, setHoverPoint] = useState<{ x: number; y: number } | null>(null);
  const [drawingPolygonPoints, setDrawingPolygonPoints] = useState<number[]>([]);
  const [freehandPoints, setFreehandPoints] = useState<number[] | null>(null);
  const [dragShape, setDragShape] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);

  const [selectionBox, setSelectionBox] = useState<SelectionBox>({
    visible: false,
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 0,
  });
  // Area Box Fill states (drag box -> pick 10/15/20/25/custom -> Place)
  const [areaFillDrag, setAreaFillDrag] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);
  const [pendingAreaFill, setPendingAreaFill] = useState<AreaFillRect | null>(null);
  const [areaFillCount, setAreaFillCount] = useState(15);
  const [guides, setGuides] = useState<GuideLine[]>([]);
  const [spacePressed, setSpacePressed] = useState(false);

  // Pinch zoom / two-finger pan refs (ref-backed for jitter-free 60fps mobile gestures)
  const lastTouchDist = useRef<number | null>(null);
  const lastTouchCenter = useRef<{ x: number; y: number } | null>(null);
  const isPanningRef = useRef(false);
  const hadTwoFingersRef = useRef(false);
  const panStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const liveTransformRef = useRef<{ zoom: number; panX: number; panY: number }>({
    zoom: 1,
    panX: 0,
    panY: 0,
  });
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 });
  const dragMoveSnapshotDone = useRef(false);
  const isErasingRef = useRef(false);
  const eraseSwipeSnapshotRef = useRef(false);
  // Ref-backed multi-point line state for instant, zero-drop touch drag-to-draw
  const drawingLinePointsRef = useRef<number[]>([]);
  const isDraggingLineRef = useRef(false);
  const lineDragStartPtRef = useRef<{ x: number; y: number } | null>(null);
  const lineDragMovedRef = useRef(false);
  const lastLineDragPtRef = useRef<{ x: number; y: number } | null>(null);
  // Ref-backed Street Swipe & Area Box Fill house placement
  const isSwipingHousesRef = useRef(false);
  const swipeHouseLastPtRef = useRef<{ x: number; y: number } | null>(null);
  const swipeHouseSnapshotDoneRef = useRef(false);
  const swipeHouseCountRef = useRef(0);
  const areaFillDragRef = useRef<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const groupDragRef = useRef<{
    anchorId: string;
    anchorStartX: number;
    anchorStartY: number;
    items: Array<{ id: string; startX: number; startY: number; node: Konva.Node }>;
  } | null>(null);

  // Store selectors
  const project = useEditorStore((s) => s.project);
  const toolMode = useEditorStore((s) => s.toolMode);
  const housePlacementMode = useEditorStore((s) => s.housePlacementMode);
  const activeSymbolKind = useEditorStore((s) => s.activeSymbolKind);
  const activeSymbolSize = useEditorStore((s) => s.activeSymbolSize);
  const activeShapeKind = useEditorStore((s) => s.activeShapeKind);
  const textSettings = useEditorStore((s) => s.textSettings);
  const lineSettings = useEditorStore((s) => s.lineSettings);
  const shapeSettings = useEditorStore((s) => s.shapeSettings);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const editingTextId = useEditorStore((s) => s.editingTextId);
  const editingTemplateField = useEditorStore((s) => s.editingTemplateField);
  const zoom = useEditorStore((s) => s.zoom);
  const panX = useEditorStore((s) => s.panX);
  const panY = useEditorStore((s) => s.panY);
  const showGrid = useEditorStore((s) => s.showGrid);
  const snapToGrid = useEditorStore((s) => s.snapToGrid);
  const snapToStreet = useEditorStore((s) => s.snapToStreet);
  const groupSelectMode = useEditorStore((s) => s.groupSelectMode);
  const showSettlementCountsOnMap = useEditorStore((s) => s.showSettlementCountsOnMap);
  const templateUnlocked = useEditorStore((s) => s.templateUnlocked);
  const resizeHandlesEnabled = useEditorStore((s) => s.resizeHandlesEnabled);

  const setSelectedIds = useEditorStore((s) => s.setSelectedIds);
  const setEditingTextId = useEditorStore((s) => s.setEditingTextId);
  const setEditingTemplateField = useEditorStore((s) => s.setEditingTemplateField);
  const setEditingLegendSlot = useEditorStore((s) => s.setEditingLegendSlot);
  const setContextMenu = useEditorStore((s) => s.setContextMenu);
  const closeContextMenu = useEditorStore((s) => s.closeContextMenu);
  const eraseObjectById = useEditorStore((s) => s.eraseObjectById);
  const setZoom = useEditorStore((s) => s.setZoom);
  const setPan = useEditorStore((s) => s.setPan);
  const addHouseAt = useEditorStore((s) => s.addHouseAt);
  const addHousesBatchAt = useEditorStore((s) => s.addHousesBatchAt);
  const addObject = useEditorStore((s) => s.addObject);
  const updateObject = useEditorStore((s) => s.updateObject);
  const updateObjectsBatch = useEditorStore((s) => s.updateObjectsBatch);
  const deleteById = useEditorStore((s) => s.deleteById);
  const showToast = useEditorStore((s) => s.showToast);
  const pushHistorySnapshot = useEditorStore((s) => s.pushHistorySnapshot);
  const updateTemplateField = useEditorStore((s) => s.updateTemplateField);
  const updateTemplateOffset = useEditorStore((s) => s.updateTemplateOffset);
  const updateTraceImage = useEditorStore((s) => s.updateTraceImage);

  const activePage = useMemo(
    () => project.pages.find((p) => p.id === project.activePageId) || project.pages[0],
    [project.pages, project.activePageId]
  );

  const pageLayout = useMemo(
    () => getPageLayout(activePage.orientation),
    [activePage.orientation]
  );
  const DRAW_AREA = pageLayout.drawArea;
  const PAGE_WIDTH = pageLayout.width;
  const PAGE_HEIGHT = pageLayout.height;

  const autoHouseCount = useMemo(() => countHouses(activePage), [activePage]);
  const autoSchMCount = useMemo(
    () => countSchoolsAndMadarsas(activePage),
    [activePage]
  );
  const activeSettlementCountMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!showSettlementCountsOnMap) return map;
    const summary = computeSettlementCounts(activePage);
    for (const entry of summary.entries) {
      map.set(entry.settlement.id, entry.count);
    }
    return map;
  }, [activePage, showSettlementCountsOnMap]);

  const snapValue = useCallback(
    (v: number) => (snapToGrid ? Math.round(v / GRID_SIZE) * GRID_SIZE : v),
    [snapToGrid]
  );

  const DRAW_MAX_X = DRAW_AREA.x + DRAW_AREA.width;
  const DRAW_MAX_Y = DRAW_AREA.y + DRAW_AREA.height;

  const isInsideDrawArea = useCallback(
    (x: number, y: number) =>
      x >= DRAW_AREA.x && x <= DRAW_MAX_X && y >= DRAW_AREA.y && y <= DRAW_MAX_Y,
    [DRAW_AREA.x, DRAW_AREA.y, DRAW_MAX_X, DRAW_MAX_Y]
  );

  const clampToDrawArea = useCallback(
    (x: number, y: number, padX = 0, padY = padX) => ({
      x: Math.max(DRAW_AREA.x + padX, Math.min(DRAW_MAX_X - padX, x)),
      y: Math.max(DRAW_AREA.y + padY, Math.min(DRAW_MAX_Y - padY, y)),
    }),
    [DRAW_AREA.x, DRAW_AREA.y, DRAW_MAX_X, DRAW_MAX_Y]
  );

  const snapEndpointTo8Angles = useCallback(
    (x0: number, y0: number, rawX: number, rawY: number) => {
      const dx = rawX - x0;
      const dy = rawY - y0;
      const dist = Math.hypot(dx, dy);
      if (dist < 1) return { x: x0, y: y0 };
      const step = Math.PI / 4;
      const angle = Math.round(Math.atan2(dy, dx) / step) * step;
      const rawCos = Math.cos(angle);
      const rawSin = Math.sin(angle);
      const ux = Math.abs(rawCos) < 1e-6 ? 0 : rawCos;
      const uy = Math.abs(rawSin) < 1e-6 ? 0 : rawSin;

      let maxT = dist;
      if (ux > 0) maxT = Math.min(maxT, (DRAW_MAX_X - x0) / ux);
      else if (ux < 0) maxT = Math.min(maxT, (DRAW_AREA.x - x0) / ux);
      if (uy > 0) maxT = Math.min(maxT, (DRAW_MAX_Y - y0) / uy);
      else if (uy < 0) maxT = Math.min(maxT, (DRAW_AREA.y - y0) / uy);

      const t = Math.max(0, Math.min(dist, maxT));
      return {
        x: x0 + ux * t,
        y: y0 + uy * t,
      };
    },
    [DRAW_AREA.x, DRAW_AREA.y, DRAW_MAX_X, DRAW_MAX_Y]
  );

  // Keep live transform ref in sync with Zustand store updates
  useEffect(() => {
    liveTransformRef.current = { zoom, panX, panY };
  }, [zoom, panX, panY]);

  // Keep at least a comfortable margin of the A4 page reachable inside viewport
  const clampPan = useCallback(
    (nextX: number, nextY: number, nextZoom: number) => {
      const el = containerRef.current;
      if (!el) return { x: nextX, y: nextY };
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      const pw = PAGE_WIDTH * nextZoom;
      const ph = PAGE_HEIGHT * nextZoom;
      const keepVisibleX = Math.min(pw * 0.45, Math.max(90, vw * 0.28));
      const keepVisibleY = Math.min(ph * 0.45, Math.max(90, vh * 0.28));
      const minX = keepVisibleX - pw;
      const maxX = vw - keepVisibleX;
      const minY = keepVisibleY - ph;
      const maxY = vh - keepVisibleY;
      return {
        x: Math.min(maxX, Math.max(minX, nextX)),
        y: Math.min(maxY, Math.max(minY, nextY)),
      };
    },
    [PAGE_WIDTH, PAGE_HEIGHT]
  );

  const applyTransform = useCallback(
    (nextZoom: number, nextPanX: number, nextPanY: number) => {
      const clampedZoom = Math.min(4, Math.max(0.25, nextZoom));
      const clamped = clampPan(nextPanX, nextPanY, clampedZoom);
      liveTransformRef.current = { zoom: clampedZoom, panX: clamped.x, panY: clamped.y };
      const stage = stageRef.current;
      if (stage) {
        stage.scale({ x: clampedZoom, y: clampedZoom });
        stage.position({ x: clamped.x, y: clamped.y });
        stage.batchDraw();
      }
      setZoom(clampedZoom);
      setPan(clamped.x, clamped.y);
    },
    [clampPan, setZoom, setPan]
  );

  const zoomAtCenter = useCallback(
    (factor: number) => {
      const el = containerRef.current;
      if (!el) return;
      const cx = el.clientWidth / 2;
      const cy = el.clientHeight / 2;
      const { zoom: curZ, panX: curX, panY: curY } = liveTransformRef.current;
      const nextZoom = Math.min(4, Math.max(0.25, curZ * factor));
      const pointX = (cx - curX) / curZ;
      const pointY = (cy - curY) / curZ;
      applyTransform(nextZoom, cx - pointX * nextZoom, cy - pointY * nextZoom);
    },
    [applyTransform]
  );

  const fitToScreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (w <= 0 || h <= 0) return;
    const padX = w < 640 ? 10 : 36;
    const padY = w < 640 ? 10 : 46;
    const scaleX = (w - padX * 2) / PAGE_WIDTH;
    const scaleY = (h - padY * 2) / PAGE_HEIGHT;
    const nextZoom = Math.min(1.8, Math.max(0.25, Math.min(scaleX, scaleY)));
    const nextPanX = (w - PAGE_WIDTH * nextZoom) / 2;
    const nextPanY = (h - PAGE_HEIGHT * nextZoom) / 2;
    liveTransformRef.current = { zoom: nextZoom, panX: nextPanX, panY: nextPanY };
    setZoom(nextZoom);
    setPan(nextPanX, nextPanY);
  }, [PAGE_WIDTH, PAGE_HEIGHT, setZoom, setPan]);

  // Refit page smoothly whenever orientation changes (portrait <-> landscape)
  const prevOrientationRef = useRef(pageLayout.orientation);
  useEffect(() => {
    if (prevOrientationRef.current !== pageLayout.orientation) {
      prevOrientationRef.current = pageLayout.orientation;
      const id = window.setTimeout(fitToScreen, 20);
      return () => window.clearTimeout(id);
    }
  }, [pageLayout.orientation, fitToScreen]);

  // Measure container & auto-fit on first mount
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const nw = el.clientWidth;
      const nh = el.clientHeight;
      setViewportSize((prev) =>
        prev.width === nw && prev.height === nh ? prev : { width: nw, height: nh }
      );
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    const id = window.setTimeout(fitToScreen, 40);
    return () => {
      window.clearTimeout(id);
      ro.disconnect();
    };
  }, [fitToScreen]);

  // Cancel active in-progress drawing when switching tools or pages
  useEffect(() => {
    drawingLinePointsRef.current = [];
    isDraggingLineRef.current = false;
    lineDragStartPtRef.current = null;
    lineDragMovedRef.current = false;
    lastLineDragPtRef.current = null;
    isSwipingHousesRef.current = false;
    swipeHouseLastPtRef.current = null;
    swipeHouseSnapshotDoneRef.current = false;
    swipeHouseCountRef.current = 0;
    areaFillDragRef.current = null;
    setAreaFillDrag(null);
    setPendingAreaFill(null);
    setDrawingLinePoints([]);
    setDrawingPolygonPoints([]);
    setHoverPoint(null);
    setDragShape(null);
    setFreehandPoints(null);
  }, [toolMode, housePlacementMode, activePage.id, activeShapeKind, lineSettings.kind]);

  // Attach Konva Transformer whenever Resize Handles mode is ON
  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;
    if (
      toolMode !== 'SELECT' ||
      selectedIds.length === 0 ||
      editingTextId ||
      !resizeHandlesEnabled
    ) {
      tr.nodes([]);
      tr.getLayer()?.batchDraw();
      return;
    }
    const nodes: Konva.Node[] = [];
    for (const id of selectedIds) {
      const obj = activePage.objects.find((o) => o.id === id);
      if (!obj || obj.locked || !obj.visible) continue;
      const gState = getLayerGroupState(activePage, getObjectLayerGroup(obj));
      if (gState.locked || !gState.visible) continue;
      // Don't attach box transformer to single selected line or polygon (we show vertex handles)
      if (
        selectedIds.length === 1 &&
        (obj.type === 'line' || (obj.type === 'shape' && obj.shapeKind === 'polygon'))
      ) {
        continue;
      }
      const node = stage.findOne(`#${id}`);
      if (node) nodes.push(node);
    }
    tr.nodes(nodes);
    tr.getLayer()?.batchDraw();
  }, [selectedIds, activePage, toolMode, editingTextId, resizeHandlesEnabled]);

  // Auto-focus inline text editor for instant mobile keyboard popup
  useEffect(() => {
    if (editingTextId && textInputRef.current) {
      const t = window.setTimeout(() => {
        textInputRef.current?.focus();
      }, 25);
      return () => window.clearTimeout(t);
    }
  }, [editingTextId]);

  useEffect(() => {
    if (editingTemplateField && templateInputRef.current) {
      const t = window.setTimeout(() => {
        templateInputRef.current?.focus();
        templateInputRef.current?.select();
      }, 25);
      return () => window.clearTimeout(t);
    }
  }, [editingTemplateField]);

  useEffect(() => {
    if (editingSymbolId && symbolInputRef.current) {
      const t = window.setTimeout(() => {
        const el = symbolInputRef.current;
        if (!el) return;
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }, 25);
      return () => window.clearTimeout(t);
    }
  }, [editingSymbolId]);

  // Finish active line or polygon helper
  const finishActiveLine = useCallback(() => {
    const pts = drawingLinePointsRef.current;
    if (pts.length >= 4) {
      const x0 = pts[0];
      const y0 = pts[1];
      const relPoints = pts.map((val, idx) =>
        idx % 2 === 0 ? val - x0 : val - y0
      );
      const newLine: LineObject = {
        id: generateId('line'),
        type: 'line',
        lineKind: lineSettings.kind,
        x: x0,
        y: y0,
        points: relPoints,
        stroke: lineSettings.stroke,
        strokeWidth: lineSettings.strokeWidth,
        lineStyle: lineSettings.lineStyle,
        tension: lineSettings.tension,
        arrowStart: lineSettings.arrowStart,
        arrowEnd: lineSettings.arrowEnd,
        closed: false,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity: 1,
        visible: true,
        locked: false,
      };
      addObject(newLine, true);
    }
    drawingLinePointsRef.current = [];
    isDraggingLineRef.current = false;
    lineDragStartPtRef.current = null;
    lineDragMovedRef.current = false;
    lastLineDragPtRef.current = null;
    setDrawingLinePoints([]);
    setHoverPoint(null);
  }, [lineSettings, addObject]);

  const finishActivePolygon = useCallback(() => {
    if (drawingPolygonPoints.length >= 6) {
      const x0 = drawingPolygonPoints[0];
      const y0 = drawingPolygonPoints[1];
      const relPoints = drawingPolygonPoints.map((val, idx) =>
        idx % 2 === 0 ? val - x0 : val - y0
      );
      const newPoly: ShapeObject = {
        id: generateId('shape'),
        type: 'shape',
        shapeKind: 'polygon',
        x: x0,
        y: y0,
        width: 100,
        height: 100,
        points: relPoints,
        fill: shapeSettings.fill,
        stroke: shapeSettings.stroke,
        strokeWidth: shapeSettings.strokeWidth,
        closed: true,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity: shapeSettings.opacity,
        visible: true,
        locked: false,
      };
      addObject(newPoly, true);
    }
    setDrawingPolygonPoints([]);
    setHoverPoint(null);
  }, [drawingPolygonPoints, shapeSettings, addObject]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (isInput) return;

      const store = useEditorStore.getState();

      if (e.code === 'Space' && !spacePressed) {
        setSpacePressed(true);
      }

      if (e.key === 'Escape') {
        if (drawingLinePoints.length > 0) finishActiveLine();
        else if (drawingPolygonPoints.length > 0) finishActivePolygon();
        else {
          store.setSelectedIds([]);
          store.setToolMode('SELECT');
          store.closeContextMenu();
        }
        return;
      }

      if (e.key === 'Enter') {
        if (drawingLinePoints.length >= 4) {
          finishActiveLine();
          return;
        }
        if (drawingPolygonPoints.length >= 6) {
          finishActivePolygon();
          return;
        }
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        store.redo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        store.duplicateSelected();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c') {
        if (store.selectedIds.length > 0) {
          e.preventDefault();
          store.copySelected();
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        store.pasteClipboard();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void store.saveNow();
        store.showToast('Saved locally');
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (store.selectedIds.length > 0) {
          e.preventDefault();
          store.deleteSelected();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [spacePressed, drawingLinePoints.length, drawingPolygonPoints.length, finishActiveLine, finishActivePolygon]);

  // Imperative export handle for high-res PNG and multi-page PDF
  useImperativeHandle(ref, () => ({
    fitToScreen,
    exportPageDataUrl: async (page: MapPage, pixelRatio = 2.5) => {
      if (page.id === activePage.id && stageRef.current) {
        const stage = stageRef.current;
        const oldPos = { x: stage.x(), y: stage.y() };
        const oldScale = { x: stage.scaleX(), y: stage.scaleY() };
        const gridLayer = stage.findOne('.grid-layer');
        const trLayer = stage.findOne('.ui-layer');
        const bgRect = stage.findOne('.draw-bg') as Konva.Rect | undefined;
        const prevGrid = gridLayer?.visible();
        const prevTr = trLayer?.visible();
        const prevShadow = bgRect?.shadowEnabled();

        if (gridLayer) gridLayer.visible(false);
        if (trLayer) trLayer.visible(false);
        if (bgRect) bgRect.shadowEnabled(false);
        stage.position({ x: 0, y: 0 });
        stage.scale({ x: 1, y: 1 });
        stage.draw();

        const dataUrl = stage.toDataURL({
          x: 0,
          y: 0,
          width: PAGE_WIDTH,
          height: PAGE_HEIGHT,
          pixelRatio,
          mimeType: 'image/png',
        });

        stage.position(oldPos);
        stage.scale(oldScale);
        if (gridLayer && prevGrid !== undefined) gridLayer.visible(prevGrid);
        if (trLayer && prevTr !== undefined) trLayer.visible(prevTr);
        if (bgRect && prevShadow !== undefined) bgRect.shadowEnabled(prevShadow);
        stage.batchDraw();
        return dataUrl;
      }

      // Render non-active page on offscreen export Stage and await 2 frames
      setExportPageState(page);
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );
      if (!exportStageRef.current) {
        setExportPageState(null);
        return null;
      }
      const targetLayout = getPageLayout(page.orientation);
      exportStageRef.current.draw();
      const dataUrl = exportStageRef.current.toDataURL({
        x: 0,
        y: 0,
        width: targetLayout.width,
        height: targetLayout.height,
        pixelRatio,
        mimeType: 'image/png',
      });
      setExportPageState(null);
      return dataUrl;
    },
  }));

  // Coordinate helper: screen pointer -> logical A4 page coordinates
  const getLogicalPointer = useCallback((): { x: number; y: number } | null => {
    const stage = stageRef.current;
    if (!stage) return null;
    const pos = stage.getPointerPosition();
    if (!pos) return null;
    return {
      x: (pos.x - stage.x()) / stage.scaleX(),
      y: (pos.y - stage.y()) / stage.scaleY(),
    };
  }, []);

  // Mouse wheel zoom centered on cursor
  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;
    const oldScale = stage.scaleX();
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const scaleBy = 1.09;
    const rawNew = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
    const newScale = Math.min(4, Math.max(0.25, rawNew));

    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    };

    setZoom(newScale);
    setPan(pointer.x - mousePointTo.x * newScale, pointer.y - mousePointTo.y * newScale);
  };

  // Bulletproof erase hit-test: checks direct event target, hit-canvas intersection,
  // and top-to-bottom geometric proximity (covers symbols, labels, thin lines, & mobile touch)
  const eraseAtEvent = (
    e: Konva.KonvaEventObject<MouseEvent | TouchEvent>,
    recordHistory: boolean,
    notifyLocked: boolean
  ): boolean => {
    const stage = stageRef.current;
    const tryEraseNodeChain = (startNode: Konva.Node | null): 'erased' | 'locked' | 'none' => {
      let node: Konva.Node | null = startNode;
      let sawLocked = false;
      while (node && node !== stage) {
        const id = node.id();
        if (id) {
          const obj = activePage.objects.find((o) => o.id === id);
          if (obj) {
            const gState = getLayerGroupState(activePage, getObjectLayerGroup(obj));
            if (!obj.visible || !gState.visible) {
              node = node.getParent();
              continue;
            }
            if (obj.locked || gState.locked) {
              sawLocked = true;
              if (notifyLocked) {
                showToast(
                  gState.locked
                    ? 'This layer is locked — unlock it in Layers'
                    : 'This item is locked — unlock it first'
                );
              }
              return 'locked';
            }
            if (eraseObjectById(id, recordHistory)) {
              return 'erased';
            }
          }
        }
        node = node.getParent();
      }
      return sawLocked ? 'locked' : 'none';
    };

    // 1. Direct event target (most reliable on tap / touchstart in Konva 10)
    if (notifyLocked && e.target && e.target !== stage && e.target.name() !== 'draw-bg') {
      const res = tryEraseNodeChain(e.target);
      if (res === 'erased') return true;
      if (res === 'locked') return false;
    }

    // 2. Stage hit-canvas intersection (handles swipe dragging across items)
    if (stage) {
      stage.setPointersPositions(e.evt);
      const pos = stage.getPointerPosition();
      if (pos) {
        const res = tryEraseNodeChain(stage.getIntersection(pos));
        if (res === 'erased') return true;
        if (res === 'locked') return false;
      }
    }

    // 3. Geometric top-to-bottom fallback in logical coordinates
    const pt = getLogicalPointer();
    if (!pt || !isInsideDrawArea(pt.x, pt.y)) return false;

    const tol = Math.min(18, Math.max(4, 10 / Math.max(0.4, liveTransformRef.current.zoom)));
    const distToSegment = (px: number, py: number, x1: number, y1: number, x2: number, y2: number) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    };
    const pointInPoly = (px: number, py: number, pts: number[]) => {
      let inside = false;
      for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
        const xi = pts[i];
        const yi = pts[i + 1];
        const xj = pts[j];
        const yj = pts[j + 1];
        const intersect =
          yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
        if (intersect) inside = !inside;
      }
      return inside;
    };

    const orderedTopDown = [...getOrderedObjectsForPage(activePage)].reverse();
    for (const obj of orderedTopDown) {
      const gState = getLayerGroupState(activePage, getObjectLayerGroup(obj));
      if (!obj.visible || !gState.visible) continue;

      const sx = obj.scaleX || 1;
      const sy = obj.scaleY || 1;
      let hit = false;

      if (obj.type === 'symbol' || obj.type === 'house') {
        const half = (obj.size * Math.max(Math.abs(sx), Math.abs(sy))) / 2;
        const r = Math.max(20, half + 6) + tol * 0.35;
        if (Math.hypot(pt.x - obj.x, pt.y - obj.y) <= r) {
          hit = true;
        } else if (
          obj.type === 'symbol' &&
          obj.symbolKind !== 'transit_point' &&
          obj.symbolKind !== 'aic_point' &&
          (obj.label || '').trim().length > 0
        ) {
          const fs = obj.labelFontSize || 11;
          const flipAbove = shouldFlipSymbolLabelAbove(obj, activePage.objects);
          const ly = obj.y + (flipAbove ? -half - fs - 6 : half + 2);
          const estW = Math.min(136, Math.max(36, (obj.label || '').trim().length * fs * 0.62));
          if (
            pt.x >= obj.x - estW / 2 - tol * 0.5 &&
            pt.x <= obj.x + estW / 2 + tol * 0.5 &&
            pt.y >= ly - tol * 0.4 &&
            pt.y <= ly + fs + 6 + tol * 0.4
          ) {
            hit = true;
          }
        }
      } else if (obj.type === 'text') {
        const tw = Math.max(28, obj.width * Math.abs(sx));
        const th = Math.max(18, obj.fontSize * 1.45 * Math.abs(sy));
        if (
          pt.x >= obj.x - tol * 0.4 &&
          pt.x <= obj.x + tw + tol * 0.4 &&
          pt.y >= obj.y - tol * 0.4 &&
          pt.y <= obj.y + th + tol * 0.4
        ) {
          hit = true;
        }
      } else if (obj.type === 'line') {
        const pts = obj.points;
        const lineTol = Math.max(8, (obj.strokeWidth || 2) / 2 + tol * 0.5);
        for (let i = 0; i < pts.length - 2; i += 2) {
          const x1 = obj.x + pts[i] * sx;
          const y1 = obj.y + pts[i + 1] * sy;
          const x2 = obj.x + pts[i + 2] * sx;
          const y2 = obj.y + pts[i + 3] * sy;
          if (distToSegment(pt.x, pt.y, x1, y1, x2, y2) <= lineTol) {
            hit = true;
            break;
          }
        }
      } else if (obj.type === 'shape') {
        if ((obj.shapeKind === 'polygon' || obj.shapeKind === 'freehand') && obj.points?.length) {
          const absPts: number[] = [];
          for (let i = 0; i < obj.points.length; i += 2) {
            absPts.push(obj.x + obj.points[i] * sx, obj.y + obj.points[i + 1] * sy);
          }
          const edgeTol = Math.max(7, (obj.strokeWidth || 2) / 2 + tol * 0.4);
          for (let i = 0; i < absPts.length - 2; i += 2) {
            if (distToSegment(pt.x, pt.y, absPts[i], absPts[i + 1], absPts[i + 2], absPts[i + 3]) <= edgeTol) {
              hit = true;
              break;
            }
          }
          if (!hit && obj.closed && absPts.length >= 6) {
            if (
              distToSegment(pt.x, pt.y, absPts[absPts.length - 2], absPts[absPts.length - 1], absPts[0], absPts[1]) <= edgeTol ||
              pointInPoly(pt.x, pt.y, absPts)
            ) {
              hit = true;
            }
          }
        } else {
          const w = Math.abs(obj.width * sx);
          const h = Math.abs(obj.height * sy);
          if (
            pt.x >= obj.x - 4 &&
            pt.x <= obj.x + w + 4 &&
            pt.y >= obj.y - 4 &&
            pt.y <= obj.y + h + 4
          ) {
            hit = true;
          }
        }
      }

      if (hit) {
        if (obj.locked || gState.locked) {
          if (notifyLocked) {
            showToast(
              gState.locked
                ? 'This layer is locked — unlock it in Layers'
                : 'This item is locked — unlock it first'
            );
          }
          return false;
        }
        return eraseObjectById(obj.id, recordHistory);
      }
    }

    return false;
  };

  const handleStageMouseDown = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    closeContextMenu();

    // Two-finger gesture handling for smooth mobile pan & pinch zoom
    if ('touches' in e.evt && e.evt.touches.length === 2) {
      e.evt.preventDefault();
      const t1 = e.evt.touches[0];
      const t2 = e.evt.touches[1];
      lastTouchDist.current = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      lastTouchCenter.current = {
        x: (t1.clientX + t2.clientX) / 2,
        y: (t1.clientY + t2.clientY) / 2,
      };
      hadTwoFingersRef.current = true;
      isPanningRef.current = true;
      panStartRef.current = null;
      isDraggingLineRef.current = false;
      lineDragStartPtRef.current = null;
      lineDragMovedRef.current = false;
      lastLineDragPtRef.current = null;
      isSwipingHousesRef.current = false;
      swipeHouseLastPtRef.current = null;
      swipeHouseSnapshotDoneRef.current = false;
      swipeHouseCountRef.current = 0;
      areaFillDragRef.current = null;
      setAreaFillDrag(null);
      setHoverPoint(null);
      setSelectionBox((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    // Spacebar pan or middle-button pan
    const isMiddle = 'button' in e.evt && e.evt.button === 1;
    if (spacePressed || isMiddle) {
      isPanningRef.current = true;
      const clientX = 'touches' in e.evt ? e.evt.touches[0].clientX : e.evt.clientX;
      const clientY = 'touches' in e.evt ? e.evt.touches[0].clientY : e.evt.clientY;
      panStartRef.current = {
        x: clientX,
        y: clientY,
        panX: liveTransformRef.current.panX,
        panY: liveTransformRef.current.panY,
      };
      return;
    }

    // Ignore right-click on empty stage
    if ('button' in e.evt && e.evt.button === 2) return;

    // ========== ERASER TOOL (tap or drag-swipe to remove unlocked vector items) ==========
    if (toolMode === 'ERASE') {
      if ('touches' in e.evt) e.evt.preventDefault();
      isErasingRef.current = true;
      eraseSwipeSnapshotRef.current = false;
      if (eraseAtEvent(e, true, true)) {
        eraseSwipeSnapshotRef.current = true;
      }
      return;
    }

    // Did user tap an existing map object? (Bubble check handled inside MapObjectNode)
    const clickedEmpty =
      e.target === e.target.getStage() || e.target.name() === 'draw-bg';

    // Auto-save (or remove if empty) and close active inline text box when tapping anywhere else on the canvas
    if (editingTextId) {
      const prev = activePage.objects.find((o) => o.id === editingTextId);
      if (prev && prev.type === 'text') {
        if (!prev.text.trim()) {
          deleteById(editingTextId);
        } else {
          const formatted = capitalizeTextWords(prev.text);
          if (formatted !== prev.text) {
            updateObject(prev.id, { text: formatted }, false);
          }
        }
      }
      setEditingTextId(null);
      if (toolMode !== 'SELECT' || clickedEmpty) {
        return;
      }
    }

    // On touch screens, dragging empty canvas in SELECT mode pans the map unless Group Select lasso is ON
    if ('touches' in e.evt && toolMode === 'SELECT' && clickedEmpty && !groupSelectMode) {
      const t = e.evt.touches[0];
      setSelectedIds([]);
      setEditingTextId(null);
      isPanningRef.current = true;
      panStartRef.current = {
        x: t.clientX,
        y: t.clientY,
        panX: liveTransformRef.current.panX,
        panY: liveTransformRef.current.panY,
      };
      return;
    }

    // Prevent stray tap placement right after releasing a two-finger pinch
    if ('touches' in e.evt && hadTwoFingersRef.current) {
      return;
    }

    const pt = getLogicalPointer();
    if (!pt) return;
    const sx = snapValue(pt.x);
    const sy = snapValue(pt.y);

    // Start drag lasso selection box in SELECT mode (mouse always; touch when Group Select is ON)
    if (toolMode === 'SELECT' && clickedEmpty) {
      if ('touches' in e.evt) e.evt.preventDefault();
      setSelectedIds([]);
      setEditingTextId(null);
      setSelectionBox({ visible: true, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
      return;
    }

    if (!clickedEmpty) return;

    // Block placing objects or starting lines/shapes outside the white working area
    if (!isInsideDrawArea(pt.x, pt.y)) {
      return;
    }

    const clampedPt = clampToDrawArea(sx, sy);

    // Check double-tap on empty canvas to finish line or polygon
    const now = Date.now();
    const isDoubleTap =
      now - lastTapRef.current.time < 320 &&
      Math.hypot(pt.x - lastTapRef.current.x, pt.y - lastTapRef.current.y) < 28;
    lastTapRef.current = { time: now, x: pt.x, y: pt.y };

    // ========== CONTINUOUS TEXT TOOL ==========
    if (toolMode === 'TEXT') {
      if (editingTextId) {
        // Save current & close first if tapping empty
        const prev = activePage.objects.find((o) => o.id === editingTextId);
        if (prev && prev.type === 'text') {
          if (!prev.text.trim()) {
            deleteById(editingTextId);
          } else {
            const formatted = capitalizeTextWords(prev.text);
            if (formatted !== prev.text) {
              updateObject(prev.id, { text: formatted }, false);
            }
          }
        }
        setEditingTextId(null);
        return;
      }
      const estH = Math.max(26, textSettings.fontSize * 1.5);
      const placed = findNonOverlappingTextPosition(
        clampedPt.x,
        clampedPt.y,
        170,
        estH,
        activePage.objects,
        DRAW_AREA
      );
      const newText: TextObject = {
        id: generateId('text'),
        type: 'text',
        x: placed.x,
        y: placed.y,
        text: '',
        fontSize: textSettings.fontSize,
        fontFamily: textSettings.fontFamily,
        fontStyle: textSettings.fontStyle,
        fill: textSettings.fill,
        align: textSettings.align,
        direction: textSettings.direction,
        language: textSettings.language,
        width: 170,
        backgroundColor: textSettings.backgroundColor,
        showBackground: textSettings.showBackground,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity: 1,
        visible: true,
        locked: false,
      };
      addObject(newText, true);
      setSelectedIds([newText.id]);
      setEditingTextId(newText.id);
      return;
    }

    // ========== CONTINUOUS HOUSE TOOL (Tap | Area Fill | Swipe) ==========
    if (toolMode === 'HOUSE') {
      const hSize = activePage.houseSettings.size;
      const hPad = hSize / 2;
      if (housePlacementMode === 'area') {
        if ('touches' in e.evt) e.evt.preventDefault();
        setPendingAreaFill(null);
        const startPt = clampToDrawArea(pt.x, pt.y);
        const drag = { x1: startPt.x, y1: startPt.y, x2: startPt.x, y2: startPt.y };
        areaFillDragRef.current = drag;
        setAreaFillDrag(drag);
        return;
      }
      if (housePlacementMode === 'swipe') {
        if ('touches' in e.evt) e.evt.preventDefault();
        const rawHp = snapToStreet
          ? snapPointToNearestStreet(pt.x, pt.y, hSize, activePage.objects)
          : pt;
        const hp = clampToDrawArea(rawHp.x, rawHp.y, hPad);
        isSwipingHousesRef.current = true;
        swipeHouseLastPtRef.current = hp;
        swipeHouseSnapshotDoneRef.current = true;
        swipeHouseCountRef.current = 1;
        addHousesBatchAt([hp], true);
        return;
      }
      const hp = clampToDrawArea(sx, sy, hPad);
      addHouseAt(hp.x, hp.y);
      return;
    }

    // ========== CONTINUOUS SYMBOL TOOL ==========
    if (toolMode === 'SYMBOL') {
      const uniqueName = UNIQUE_PAGE_SYMBOLS[activeSymbolKind];
      if (uniqueName) {
        const existingSym = activePage.objects.find(
          (o): o is SymbolObject => o.type === 'symbol' && o.symbolKind === activeSymbolKind
        );
        if (existingSym) {
          setSelectedIds([existingSym.id]);
          showToast(`Only 1 ${uniqueName} allowed per page`);
          return;
        }
      }
      const meta = SYMBOL_LIBRARY.find((m) => m.kind === activeSymbolKind);
      const symSize = activeSymbolSize || meta?.defaultSize || 28;
      const sp = clampToDrawArea(sx, sy, symSize / 2);
      const defaultLabel =
        activeSymbolKind === 'cvs'
          ? getAutoCvsLabel(activePage.fields)
          : activeSymbolKind === 'transit_point'
            ? 'T-'
            : activeSymbolKind === 'aic_point'
              ? 'AIC-'
              : '';
      const sym: SymbolObject = {
        id: generateId('sym'),
        type: 'symbol',
        symbolKind: activeSymbolKind,
        x: sp.x,
        y: sp.y,
        size: symSize,
        label: defaultLabel,
        labelFontSize: 11,
        labelDirection: 'ltr',
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity: 1,
        visible: true,
        locked: false,
      };
      addObject(sym, true);
      if (PROMPT_LABEL_SYMBOLS.has(sym.symbolKind)) {
        setSelectedIds([sym.id]);
        setEditingSymbolId(sym.id);
      }
      return;
    }

    // ========== CONTINUOUS MULTI-POINT / FREEHAND ARROW LINE TOOL ==========
    if (toolMode === 'LINE') {
      if (
        lineSettings.kind === 'arrow_line' ||
        lineSettings.kind === 'double_arrow'
      ) {
        const fp = clampToDrawArea(pt.x, pt.y);
        setFreehandPoints([fp.x, fp.y]);
        return;
      }
      const existing = drawingLinePointsRef.current;
      if (isDoubleTap && existing.length >= 4) {
        finishActiveLine();
        return;
      }
      const continueThreshold = Math.min(
        28,
        Math.max(10, 12 / Math.max(0.3, liveTransformRef.current.zoom))
      );
      const isContinuingFromLast =
        existing.length >= 2 &&
        Math.hypot(
          clampedPt.x - existing[existing.length - 2],
          clampedPt.y - existing[existing.length - 1]
        ) <= continueThreshold;

      if (!isContinuingFromLast) {
        const nextPts = [...existing, clampedPt.x, clampedPt.y];
        drawingLinePointsRef.current = nextPts;
        setDrawingLinePoints(nextPts);
        lineDragStartPtRef.current = clampedPt;
      } else {
        lineDragStartPtRef.current = {
          x: existing[existing.length - 2],
          y: existing[existing.length - 1],
        };
      }
      isDraggingLineRef.current = true;
      lineDragMovedRef.current = false;
      lastLineDragPtRef.current = clampedPt;
      setHoverPoint({ x: clampedPt.x, y: clampedPt.y });
      return;
    }

    // ========== SHAPE TOOL ==========
    if (toolMode === 'SHAPE') {
      if (activeShapeKind === 'polygon') {
        if (isDoubleTap && drawingPolygonPoints.length >= 6) {
          finishActivePolygon();
          return;
        }
        setDrawingPolygonPoints((prev) => [...prev, clampedPt.x, clampedPt.y]);
        setHoverPoint({ x: clampedPt.x, y: clampedPt.y });
      } else if (activeShapeKind === 'freehand') {
        const fp = clampToDrawArea(pt.x, pt.y);
        setFreehandPoints([fp.x, fp.y]);
      } else {
        setDragShape({ x: clampedPt.x, y: clampedPt.y, w: 0, h: 0 });
      }
    }
  };

  const handleStageMouseMove = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    // Two-finger pan & pinch zoom using live ref values (zero stale closure lag)
    if ('touches' in e.evt && e.evt.touches.length === 2) {
      e.evt.preventDefault();
      const t1 = e.evt.touches[0];
      const t2 = e.evt.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const center = {
        x: (t1.clientX + t2.clientX) / 2,
        y: (t1.clientY + t2.clientY) / 2,
      };
      if (lastTouchDist.current && lastTouchDist.current > 0 && lastTouchCenter.current && stageRef.current) {
        const { zoom: curZ, panX: curX, panY: curY } = liveTransformRef.current;
        const scaleChange = dist / lastTouchDist.current;
        const newZoom = Math.min(4, Math.max(0.25, curZ * scaleChange));
        const dx = center.x - lastTouchCenter.current.x;
        const dy = center.y - lastTouchCenter.current.y;
        const rect = stageRef.current.container().getBoundingClientRect();
        const cx = center.x - rect.left;
        const cy = center.y - rect.top;
        const pointX = (cx - curX) / curZ;
        const pointY = (cy - curY) / curZ;
        applyTransform(newZoom, cx - pointX * newZoom + dx, cy - pointY * newZoom + dy);
      }
      lastTouchDist.current = dist;
      lastTouchCenter.current = center;
      hadTwoFingersRef.current = true;
      isPanningRef.current = true;
      panStartRef.current = null;
      return;
    }

    // Smooth 1-finger pan (including right after releasing one finger from a pinch)
    if (isPanningRef.current && panStartRef.current) {
      if ('touches' in e.evt) e.evt.preventDefault();
      const clientX = 'touches' in e.evt ? e.evt.touches[0].clientX : e.evt.clientX;
      const clientY = 'touches' in e.evt ? e.evt.touches[0].clientY : e.evt.clientY;
      applyTransform(
        liveTransformRef.current.zoom,
        panStartRef.current.panX + (clientX - panStartRef.current.x),
        panStartRef.current.panY + (clientY - panStartRef.current.y)
      );
      return;
    }

    // Stay safe while transitioning out of a 2-finger pinch
    if ('touches' in e.evt && hadTwoFingersRef.current) {
      return;
    }

    // Continuous drag-to-erase across unlocked vector items (single Undo step per swipe)
    if (toolMode === 'ERASE' && isErasingRef.current) {
      if ('touches' in e.evt) e.evt.preventDefault();
      if (eraseAtEvent(e, !eraseSwipeSnapshotRef.current, false)) {
        eraseSwipeSnapshotRef.current = true;
      }
      return;
    }

    const pt = getLogicalPointer();
    if (!pt) return;

    if (selectionBox.visible) {
      if ('touches' in e.evt) e.evt.preventDefault();
      setSelectionBox((prev) => ({ ...prev, x2: pt.x, y2: pt.y }));
      return;
    }

    if (toolMode === 'HOUSE' && areaFillDragRef.current) {
      if ('touches' in e.evt) e.evt.preventDefault();
      const endPt = clampToDrawArea(pt.x, pt.y);
      const next = { ...areaFillDragRef.current, x2: endPt.x, y2: endPt.y };
      areaFillDragRef.current = next;
      setAreaFillDrag(next);
      return;
    }

    if (toolMode === 'HOUSE' && isSwipingHousesRef.current && swipeHouseLastPtRef.current) {
      if ('touches' in e.evt) e.evt.preventDefault();
      const hSize = activePage.houseSettings.size;
      const hPad = hSize / 2;
      const spacing = Math.max(16, Math.round(hSize * 0.92));
      const curPt = clampToDrawArea(pt.x, pt.y, hPad);
      const last = swipeHouseLastPtRef.current;
      const dx = curPt.x - last.x;
      const dy = curPt.y - last.y;
      const dist = Math.hypot(dx, dy);
      if (dist >= spacing) {
        const steps = Math.floor(dist / spacing);
        const ux = dx / dist;
        const uy = dy / dist;
        const minGap = Math.max(12, Math.round(hSize * 0.78));
        const occupied: Array<{ x: number; y: number; size: number }> =
          activePage.objects.flatMap((o) =>
            o.type === 'house' && o.visible ? [{ x: o.x, y: o.y, size: o.size }] : []
          );
        const pts: Array<{ x: number; y: number }> = [];
        for (let i = 1; i <= steps; i++) {
          const rx = last.x + ux * spacing * i;
          const ry = last.y + uy * spacing * i;
          const snappedPt = snapToStreet
            ? snapPointToNearestStreet(rx, ry, hSize, activePage.objects)
            : { x: rx, y: ry };
          const p = clampToDrawArea(snappedPt.x, snappedPt.y, hPad);
          const overlaps = occupied.some(
            (h) =>
              Math.hypot(p.x - h.x, p.y - h.y) <
              Math.min(minGap, Math.round(((hSize + h.size) / 2) * 0.78))
          );
          if (!overlaps) {
            occupied.push({ x: p.x, y: p.y, size: hSize });
            pts.push(p);
          }
        }
        if (pts.length > 0) {
          swipeHouseLastPtRef.current = pts[pts.length - 1];
          swipeHouseCountRef.current += pts.length;
          addHousesBatchAt(pts, !swipeHouseSnapshotDoneRef.current);
          swipeHouseSnapshotDoneRef.current = true;
        } else if (dist >= spacing * 1.5) {
          swipeHouseLastPtRef.current = curPt;
        }
      }
      return;
    }

    const clampedHover = clampToDrawArea(snapValue(pt.x), snapValue(pt.y));

    if (toolMode === 'LINE') {
      if (lineSettings.kind === 'double_arrow' && freehandPoints) {
        if ('touches' in e.evt) e.evt.preventDefault();
        setFreehandPoints((prev) => {
          if (!prev) return null;
          const endPt = snapEndpointTo8Angles(prev[0], prev[1], pt.x, pt.y);
          if (Math.hypot(endPt.x - prev[0], endPt.y - prev[1]) < 4) {
            return [prev[0], prev[1]];
          }
          return [prev[0], prev[1], endPt.x, endPt.y];
        });
        return;
      }
      if (lineSettings.kind === 'arrow_line' && freehandPoints) {
        if ('touches' in e.evt) e.evt.preventDefault();
        const fp = clampToDrawArea(pt.x, pt.y);
        setFreehandPoints((prev) => {
          if (!prev) return null;
          const lx = prev[prev.length - 2];
          const ly = prev[prev.length - 1];
          if (Math.hypot(fp.x - lx, fp.y - ly) < 3) return prev;
          return [...prev, fp.x, fp.y];
        });
        return;
      }
      if (drawingLinePointsRef.current.length > 0) {
        if (isDraggingLineRef.current) {
          if ('touches' in e.evt) e.evt.preventDefault();
          const start = lineDragStartPtRef.current;
          if (start && Math.hypot(clampedHover.x - start.x, clampedHover.y - start.y) >= 6) {
            lineDragMovedRef.current = true;
          }
          lastLineDragPtRef.current = clampedHover;
        }
        setHoverPoint(clampedHover);
      }
      return;
    }

    if (toolMode === 'SHAPE') {
      if (activeShapeKind === 'polygon' && drawingPolygonPoints.length > 0) {
        setHoverPoint(clampedHover);
      } else if (activeShapeKind === 'freehand' && freehandPoints) {
        if ('touches' in e.evt) e.evt.preventDefault();
        const fp = clampToDrawArea(pt.x, pt.y);
        setFreehandPoints((prev) => (prev ? [...prev, fp.x, fp.y] : null));
      } else if (dragShape) {
        setDragShape((prev) =>
          prev
            ? {
                ...prev,
                w: clampedHover.x - prev.x,
                h: clampedHover.y - prev.y,
              }
            : null
        );
      }
    }
  };

  const handleStageMouseUp = (e?: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    const remainingTouches = e && 'touches' in e.evt ? e.evt.touches.length : 0;

    // When lifting one finger from a 2-finger pinch, keep panning smoothly with the remaining finger
    if (remainingTouches === 1 && e && 'touches' in e.evt) {
      const t = e.evt.touches[0];
      lastTouchDist.current = null;
      lastTouchCenter.current = null;
      isPanningRef.current = true;
      panStartRef.current = {
        x: t.clientX,
        y: t.clientY,
        panX: liveTransformRef.current.panX,
        panY: liveTransformRef.current.panY,
      };
      return;
    }

    lastTouchDist.current = null;
    lastTouchCenter.current = null;
    if (remainingTouches === 0) {
      hadTwoFingersRef.current = false;
    }
    if (isPanningRef.current) {
      isPanningRef.current = false;
      panStartRef.current = null;
      return;
    }

    if (isErasingRef.current) {
      isErasingRef.current = false;
      eraseSwipeSnapshotRef.current = false;
      return;
    }

    if (toolMode === 'HOUSE' && areaFillDragRef.current) {
      const drag = areaFillDragRef.current;
      areaFillDragRef.current = null;
      setAreaFillDrag(null);
      const x = Math.min(drag.x1, drag.x2);
      const y = Math.min(drag.y1, drag.y2);
      const width = Math.abs(drag.x2 - drag.x1);
      const height = Math.abs(drag.y2 - drag.y1);
      if (width >= 28 && height >= 24) {
        const hSize = activePage.houseSettings.size;
        const maxFit = computeAreaFillCapacity(width, height, hSize);
        setAreaFillCount(maxFit);
        setPendingAreaFill({
          x,
          y,
          width,
          height,
          fromRight: drag.x2 < drag.x1,
          fromBottom: drag.y2 < drag.y1,
          verticalFirst: height > width,
        });
      }
      return;
    }

    if (toolMode === 'HOUSE' && isSwipingHousesRef.current) {
      const total = swipeHouseCountRef.current;
      isSwipingHousesRef.current = false;
      swipeHouseLastPtRef.current = null;
      swipeHouseSnapshotDoneRef.current = false;
      swipeHouseCountRef.current = 0;
      if (total >= 2) {
        showToast(`Placed ${total} houses (Undo removes swipe)`);
      }
      return;
    }

    if (selectionBox.visible) {
      const bx = Math.min(selectionBox.x1, selectionBox.x2);
      const by = Math.min(selectionBox.y1, selectionBox.y2);
      const bw = Math.abs(selectionBox.x2 - selectionBox.x1);
      const bh = Math.abs(selectionBox.y2 - selectionBox.y1);
      if (bw > 6 && bh > 6) {
        const bx2 = bx + bw;
        const by2 = by + bh;
        const picked = activePage.objects
          .filter((o) => {
            if (!o.visible || o.locked) return false;
            const gState = getLayerGroupState(activePage, getObjectLayerGroup(o));
            if (gState.locked || !gState.visible) return false;
            const sx = o.scaleX ?? 1;
            const sy = o.scaleY ?? 1;
            let minX = o.x;
            let minY = o.y;
            let maxX = o.x;
            let maxY = o.y;
            if (
              o.type === 'line' ||
              (o.type === 'shape' &&
                (o.shapeKind === 'polygon' || o.shapeKind === 'freehand') &&
                o.points)
            ) {
              const pts = o.points || [];
              minX = Infinity;
              minY = Infinity;
              maxX = -Infinity;
              maxY = -Infinity;
              for (let i = 0; i < pts.length; i += 2) {
                const px = o.x + pts[i] * sx;
                const py = o.y + pts[i + 1] * sy;
                if (px < minX) minX = px;
                if (py < minY) minY = py;
                if (px > maxX) maxX = px;
                if (py > maxY) maxY = py;
              }
              if (!Number.isFinite(minX)) {
                minX = o.x;
                minY = o.y;
                maxX = o.x;
                maxY = o.y;
              } else {
                const pad = Math.max(4, (o.strokeWidth || 2) / 2);
                minX -= pad;
                minY -= pad;
                maxX += pad;
                maxY += pad;
              }
            } else if (o.type === 'shape') {
              const w = Math.abs(o.width * sx);
              const h = Math.abs(o.height * sy);
              maxX = o.x + w;
              maxY = o.y + h;
            } else if (o.type === 'house' || o.type === 'symbol') {
              const half = (o.size * Math.max(Math.abs(sx), Math.abs(sy))) / 2;
              minX = o.x - half;
              minY = o.y - half;
              maxX = o.x + half;
              maxY = o.y + half;
            } else {
              const tw = Math.max(30, o.width * Math.abs(sx));
              const th = Math.max(18, o.fontSize * 1.4 * Math.abs(sy));
              maxX = o.x + tw;
              maxY = o.y + th;
            }
            return maxX >= bx && minX <= bx2 && maxY >= by && minY <= by2;
          })
          .map((o) => o.id);
        setSelectedIds(picked);
        if (picked.length > 0 && groupSelectMode) {
          showToast(`Selected ${picked.length} item${picked.length === 1 ? '' : 's'}`);
        }
      }
      setSelectionBox({ visible: false, x1: 0, y1: 0, x2: 0, y2: 0 });
      return;
    }

    if (toolMode === 'LINE' && isDraggingLineRef.current) {
      const moved = lineDragMovedRef.current;
      const endPt = lastLineDragPtRef.current;
      isDraggingLineRef.current = false;
      lineDragStartPtRef.current = null;
      lineDragMovedRef.current = false;
      lastLineDragPtRef.current = null;
      if (moved && endPt) {
        const existing = drawingLinePointsRef.current;
        if (existing.length >= 2) {
          const lx = existing[existing.length - 2];
          const ly = existing[existing.length - 1];
          if (Math.hypot(endPt.x - lx, endPt.y - ly) >= 6) {
            const nextPts = [...existing, endPt.x, endPt.y];
            drawingLinePointsRef.current = nextPts;
            setDrawingLinePoints(nextPts);
          }
        }
        // Clear dangling rubber-band preview after drag-release so committed points match what user sees
        setHoverPoint(null);
      }
      return;
    }

    if (freehandPoints) {
      if (
        toolMode === 'LINE' &&
        (lineSettings.kind === 'arrow_line' ||
          lineSettings.kind === 'double_arrow')
      ) {
        const isDouble = lineSettings.kind === 'double_arrow';
        const minOk =
          freehandPoints.length >= 4 &&
          (!isDouble ||
            Math.hypot(
              freehandPoints[2] - freehandPoints[0],
              freehandPoints[3] - freehandPoints[1]
            ) >= 6);
        if (minOk) {
          const x0 = freehandPoints[0];
          const y0 = freehandPoints[1];
          const rel = freehandPoints.map((v, idx) => (idx % 2 === 0 ? v - x0 : v - y0));
          const arrowLine: LineObject = {
            id: generateId('line'),
            type: 'line',
            lineKind: lineSettings.kind,
            x: x0,
            y: y0,
            points: rel,
            stroke: lineSettings.stroke,
            strokeWidth: lineSettings.strokeWidth,
            lineStyle: lineSettings.lineStyle,
            tension: isDouble ? 0 : lineSettings.tension || 0.3,
            arrowStart: lineSettings.arrowStart,
            arrowEnd: lineSettings.arrowEnd,
            closed: false,
            rotation: 0,
            scaleX: 1,
            scaleY: 1,
            opacity: 1,
            visible: true,
            locked: false,
          };
          addObject(arrowLine, false);
        }
        setFreehandPoints(null);
        return;
      }

      if (freehandPoints.length >= 6) {
        const x0 = freehandPoints[0];
        const y0 = freehandPoints[1];
        const rel = freehandPoints.map((v, idx) => (idx % 2 === 0 ? v - x0 : v - y0));
        const shape: ShapeObject = {
          id: generateId('shape'),
          type: 'shape',
          shapeKind: 'freehand',
          x: x0,
          y: y0,
          width: 50,
          height: 50,
          points: rel,
          fill: shapeSettings.fill,
          stroke: shapeSettings.stroke,
          strokeWidth: shapeSettings.strokeWidth,
          closed: false,
          rotation: 0,
          scaleX: 1,
          scaleY: 1,
          opacity: shapeSettings.opacity,
          visible: true,
          locked: false,
        };
        addObject(shape, true);
        setFreehandPoints(null);
        return;
      }
      setFreehandPoints(null);
      return;
    }

    if (dragShape) {
      const w = Math.abs(dragShape.w);
      const h = Math.abs(dragShape.h);
      if (w >= 8 && h >= 8) {
        const x = dragShape.w < 0 ? dragShape.x + dragShape.w : dragShape.x;
        const y = dragShape.h < 0 ? dragShape.y + dragShape.h : dragShape.y;
        const shape: ShapeObject = {
          id: generateId('shape'),
          type: 'shape',
          shapeKind: activeShapeKind,
          x,
          y,
          width: w,
          height: h,
          fill: shapeSettings.fill,
          stroke: shapeSettings.stroke,
          strokeWidth: shapeSettings.strokeWidth,
          closed: true,
          rotation: 0,
          scaleX: 1,
          scaleY: 1,
          opacity: shapeSettings.opacity,
          visible: true,
          locked: false,
        };
        addObject(shape, true);
      }
      setDragShape(null);
    }
  };

  // Object callbacks
  const handleSelectObject = useCallback(
    (id: string, additive: boolean) => {
      if (toolMode === 'ERASE') {
        eraseObjectById(id, true);
        return;
      }
      if (additive || groupSelectMode) {
        const exists = selectedIds.includes(id);
        setSelectedIds(
          exists ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]
        );
      } else {
        setSelectedIds([id]);
      }
    },
    [toolMode, groupSelectMode, eraseObjectById, selectedIds, setSelectedIds]
  );

  const handleDoubleInteract = useCallback(
    (obj: MapObject) => {
      if (toolMode === 'ERASE') return;
      if (obj.type === 'text' && !obj.locked) {
        setSelectedIds([obj.id]);
        setEditingTextId(obj.id);
      } else if (
        obj.type === 'symbol' &&
        PROMPT_LABEL_SYMBOLS.has(obj.symbolKind) &&
        !obj.locked
      ) {
        setSelectedIds([obj.id]);
        if (
          (obj.symbolKind === 'transit_point' || obj.symbolKind === 'aic_point') &&
          !(obj.label || '').trim()
        ) {
          updateObject(
            obj.id,
            { label: obj.symbolKind === 'aic_point' ? 'AIC-' : 'T-' },
            false
          );
        }
        setEditingSymbolId(obj.id);
      }
    },
    [toolMode, setSelectedIds, setEditingTextId]
  );

  const handleObjDragStart = useCallback(
    (obj: MapObject, e: Konva.KonvaEventObject<DragEvent>) => {
      dragMoveSnapshotDone.current = false;
      if (!selectedIds.includes(obj.id)) {
        groupDragRef.current = null;
        setSelectedIds([obj.id]);
        return;
      }
      if (selectedIds.length >= 2) {
        const stage = e.target.getStage();
        if (stage) {
          const items: Array<{ id: string; startX: number; startY: number; node: Konva.Node }> = [];
          for (const id of selectedIds) {
            if (id === obj.id) continue;
            const targetObj = activePage.objects.find((o) => o.id === id);
            if (!targetObj || targetObj.locked) continue;
            const gState = getLayerGroupState(activePage, getObjectLayerGroup(targetObj));
            if (gState.locked || !gState.visible) continue;
            const node = stage.findOne(`#${id}`);
            if (node) {
              items.push({ id, startX: node.x(), startY: node.y(), node });
            }
          }
          groupDragRef.current = {
            anchorId: obj.id,
            anchorStartX: e.target.x(),
            anchorStartY: e.target.y(),
            items,
          };
          return;
        }
      }
      groupDragRef.current = null;
    },
    [selectedIds, setSelectedIds, activePage]
  );

  // Smart alignment guides while dragging (clamped strictly inside DRAW_AREA) + synchronized group drag
  const handleObjDragMove = useCallback(
    (obj: MapObject, e: Konva.KonvaEventObject<DragEvent>) => {
      const node = e.target;
      let nx = node.x();
      let ny = node.y();

      if (snapToGrid) {
        nx = Math.round(nx / GRID_SIZE) * GRID_SIZE;
        ny = Math.round(ny / GRID_SIZE) * GRID_SIZE;
      }

      const activeGuides: GuideLine[] = [];
      const threshold = 5;
      const gDrag = groupDragRef.current;
      const isGroupDrag = Boolean(gDrag && gDrag.anchorId === obj.id && gDrag.items.length > 0);
      if (!isGroupDrag) {
        for (const other of activePage.objects) {
          if (other.id === obj.id || !other.visible) continue;
          if (Math.abs(other.x - nx) < threshold) {
            nx = other.x;
            activeGuides.push({ orientation: 'V', pos: other.x });
          }
          if (Math.abs(other.y - ny) < threshold) {
            ny = other.y;
            activeGuides.push({ orientation: 'H', pos: other.y });
          }
          if (activeGuides.length >= 2) break;
        }
      }

      const pad =
        obj.type === 'house' || obj.type === 'symbol' ? obj.size / 2 : 0;
      const clamped = clampToDrawArea(nx, ny, pad);

      node.x(clamped.x);
      node.y(clamped.y);

      if (isGroupDrag && gDrag) {
        const dx = clamped.x - gDrag.anchorStartX;
        const dy = clamped.y - gDrag.anchorStartY;
        for (const item of gDrag.items) {
          item.node.x(item.startX + dx);
          item.node.y(item.startY + dy);
        }
      }

      setGuides(activeGuides);
    },
    [activePage.objects, snapToGrid, clampToDrawArea]
  );

  const handleObjDragEnd = useCallback(
    (obj: MapObject, e: Konva.KonvaEventObject<DragEvent>) => {
      setGuides([]);
      const node = e.target;
      const pad =
        obj.type === 'house' || obj.type === 'symbol' ? obj.size / 2 : 0;
      const clamped = clampToDrawArea(Math.round(node.x()), Math.round(node.y()), pad);
      const nx = clamped.x;
      const ny = clamped.y;
      node.x(nx);
      node.y(ny);

      const gDrag = groupDragRef.current;
      groupDragRef.current = null;

      if (gDrag && gDrag.anchorId === obj.id && gDrag.items.length > 0) {
        const dx = nx - gDrag.anchorStartX;
        const dy = ny - gDrag.anchorStartY;
        const updates: Array<{ id: string; patch: Partial<MapObject> }> = [];
        if (nx !== obj.x || ny !== obj.y) {
          updates.push({ id: obj.id, patch: { x: nx, y: ny } });
        }
        for (const item of gDrag.items) {
          const targetObj = activePage.objects.find((o) => o.id === item.id);
          const itemPad =
            targetObj && (targetObj.type === 'house' || targetObj.type === 'symbol')
              ? targetObj.size / 2
              : 0;
          const ic = clampToDrawArea(
            Math.round(item.startX + dx),
            Math.round(item.startY + dy),
            itemPad
          );
          item.node.x(ic.x);
          item.node.y(ic.y);
          updates.push({ id: item.id, patch: { x: ic.x, y: ic.y } });
        }
        if (updates.length > 0) {
          updateObjectsBatch(updates, true);
        }
        return;
      }

      if (nx !== obj.x || ny !== obj.y) {
        updateObject(obj.id, { x: nx, y: ny }, true);
      }
    },
    [activePage.objects, updateObject, updateObjectsBatch, clampToDrawArea]
  );

  const handleObjTransformEnd = useCallback(
    (obj: MapObject, node: Konva.Node) => {
      const scaleX = node.scaleX();
      const scaleY = node.scaleY();
      if (obj.type === 'text') {
        const t = obj as TextObject;
        node.scaleX(1);
        node.scaleY(1);
        updateObject(
          obj.id,
          {
            x: node.x(),
            y: node.y(),
            width: Math.max(40, Math.round(t.width * scaleX)),
            rotation: node.rotation(),
          },
          true
        );
      } else {
        updateObject(
          obj.id,
          {
            x: node.x(),
            y: node.y(),
            scaleX,
            scaleY,
            rotation: node.rotation(),
          },
          true
        );
      }
    },
    [updateObject]
  );

  const handleObjContextMenu = useCallback(
    (obj: MapObject, clientX: number, clientY: number) => {
      setSelectedIds([obj.id]);
      setContextMenu({
        visible: true,
        screenX: clientX,
        screenY: clientY,
        targetId: obj.id,
      });
    },
    [setSelectedIds, setContextMenu]
  );

  const handleDeleteFootprint = useCallback(
    (obj: LineObject) => {
      deleteById(obj.id);
      showToast('FootPrint deleted (Undo to restore)');
    },
    [deleteById, showToast]
  );

  const handleVertexDrag = useCallback(
    (id: string, vertexIndex: number, vx: number, vy: number, commit: boolean) => {
      const obj = activePage.objects.find((o) => o.id === id);
      if (!obj) return;
      const isEditableLine = obj.type === 'line';
      const isEditablePolygon =
        obj.type === 'shape' && obj.shapeKind === 'polygon' && Array.isArray(obj.points);
      if (!isEditableLine && !isEditablePolygon) return;
      const pts = obj.points!;
      if (!dragMoveSnapshotDone.current) {
        pushHistorySnapshot(activePage.id);
        dragMoveSnapshotDone.current = true;
      }
      const sx = obj.scaleX || 1;
      const sy = obj.scaleY || 1;
      const absClamped = clampToDrawArea(
        obj.x + snapValue(vx) * sx,
        obj.y + snapValue(vy) * sy
      );
      const nextPoints = [...pts];
      nextPoints[vertexIndex * 2] = (absClamped.x - obj.x) / sx;
      nextPoints[vertexIndex * 2 + 1] = (absClamped.y - obj.y) / sy;
      updateObject(id, { points: nextPoints }, false);
      if (commit) dragMoveSnapshotDone.current = false;
    },
    [activePage.objects, activePage.id, pushHistorySnapshot, snapValue, clampToDrawArea, updateObject]
  );

  const handleVertexInsert = useCallback(
    (id: string, afterIndex: number, vx: number, vy: number) => {
      const obj = activePage.objects.find((o) => o.id === id);
      if (!obj || (obj.type !== 'line' && !(obj.type === 'shape' && obj.shapeKind === 'polygon'))) {
        return;
      }
      const pts = obj.points;
      if (!Array.isArray(pts) || pts.length < 4) return;
      const nextPoints = [...pts];
      const insertAt = Math.min(nextPoints.length, (afterIndex + 1) * 2);
      nextPoints.splice(insertAt, 0, vx, vy);
      updateObject(id, { points: nextPoints }, true);
      showToast('Point added — drag to reposition');
    },
    [activePage.objects, updateObject, showToast]
  );

  const handleVertexDelete = useCallback(
    (id: string, vertexIndex: number) => {
      const obj = activePage.objects.find((o) => o.id === id);
      if (!obj || (obj.type !== 'line' && !(obj.type === 'shape' && obj.shapeKind === 'polygon'))) {
        return;
      }
      const pts = obj.points;
      if (!Array.isArray(pts)) return;
      const minLen = obj.type === 'line' ? 4 : 6;
      if (pts.length <= minLen) {
        showToast(obj.type === 'line' ? 'Line needs at least 2 points' : 'Area needs at least 3 points');
        return;
      }
      const nextPoints = [...pts];
      nextPoints.splice(vertexIndex * 2, 2);
      updateObject(id, { points: nextPoints }, true);
      showToast('Point removed');
    },
    [activePage.objects, updateObject, showToast]
  );

  // Subtle drawing area grid lines clipped to DRAW_AREA (only visible on screen, never exported)
  const gridLines = useMemo(() => {
    if (!showGrid) return null;
    const lines: React.ReactNode[] = [];
    const startX = Math.ceil(DRAW_AREA.x / GRID_SIZE) * GRID_SIZE;
    const startY = Math.ceil(DRAW_AREA.y / GRID_SIZE) * GRID_SIZE;
    for (let x = startX; x <= DRAW_MAX_X; x += GRID_SIZE) {
      lines.push(
        <Line
          key={`vx-${x}`}
          points={[x, DRAW_AREA.y, x, DRAW_MAX_Y]}
          stroke={x % (GRID_SIZE * 4) === 0 ? 'rgba(148,163,184,0.3)' : 'rgba(148,163,184,0.16)'}
          strokeWidth={0.75}
          listening={false}
        />
      );
    }
    for (let y = startY; y <= DRAW_MAX_Y; y += GRID_SIZE) {
      lines.push(
        <Line
          key={`hy-${y}`}
          points={[DRAW_AREA.x, y, DRAW_MAX_X, y]}
          stroke={y % (GRID_SIZE * 4) === 0 ? 'rgba(148,163,184,0.3)' : 'rgba(148,163,184,0.16)'}
          strokeWidth={0.75}
          listening={false}
        />
      );
    }
    return lines;
  }, [showGrid, DRAW_AREA.x, DRAW_AREA.y, DRAW_MAX_X, DRAW_MAX_Y]);

  // Active inline text editing object
  const editingTextObj = useMemo(() => {
    if (!editingTextId) return null;
    const obj = activePage.objects.find((o) => o.id === editingTextId);
    return obj && obj.type === 'text' ? obj : null;
  }, [editingTextId, activePage.objects]);

  const editingTeamSymbolObj = useMemo(() => {
    if (!editingSymbolId) return null;
    const obj = activePage.objects.find((o) => o.id === editingSymbolId);
    return obj && obj.type === 'symbol' && PROMPT_LABEL_SYMBOLS.has(obj.symbolKind)
      ? obj
      : null;
  }, [editingSymbolId, activePage.objects]);

  const commitTextEdit = () => {
    if (!editingTextObj) return;
    if (!editingTextObj.text.trim()) {
      deleteById(editingTextObj.id);
    } else {
      const formatted = capitalizeTextWords(editingTextObj.text);
      if (formatted !== editingTextObj.text) {
        updateObject(editingTextObj.id, { text: formatted }, false);
      }
    }
    setEditingTextId(null);
  };

  // Cursor hint per tool
  const cursorStyle = spacePressed
    ? 'grab'
    : toolMode === 'SELECT'
      ? 'default'
      : toolMode === 'TEXT'
        ? 'text'
        : 'crosshair';

  const previewLinePoints =
    drawingLinePoints.length > 0 && hoverPoint
      ? [...drawingLinePoints, hoverPoint.x, hoverPoint.y]
      : drawingLinePoints;

  const previewPolygonPoints =
    drawingPolygonPoints.length > 0 && hoverPoint
      ? [...drawingPolygonPoints, hoverPoint.x, hoverPoint.y]
      : drawingPolygonPoints;

  return (
    <div
      ref={containerRef}
      className="relative flex-1 w-full h-full overflow-hidden bg-slate-200/80 canvas-touch-lock"
      style={{ cursor: cursorStyle }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Stage
        ref={stageRef}
        width={viewportSize.width}
        height={viewportSize.height}
        x={panX}
        y={panY}
        scaleX={zoom}
        scaleY={zoom}
        onWheel={handleWheel}
        onMouseDown={handleStageMouseDown}
        onMouseMove={handleStageMouseMove}
        onMouseUp={handleStageMouseUp}
        onTouchStart={handleStageMouseDown}
        onTouchMove={handleStageMouseMove}
        onTouchEnd={handleStageMouseUp}
        onTouchCancel={handleStageMouseUp}
      >
        {/* Base Layer: White A4 Shadow + Permanent Template + Hit Background */}
        <Layer name="template-layer">
          <Rect
            name="draw-bg"
            x={0}
            y={0}
            width={PAGE_WIDTH}
            height={PAGE_HEIGHT}
            fill="#ffffff"
            shadowColor="rgba(15,23,42,0.22)"
            shadowBlur={18}
            shadowOffset={{ x: 0, y: 4 }}
          />
          <MasterTemplateLayer
            fields={activePage.fields}
            autoHouseCount={autoHouseCount}
            autoSchMCount={autoSchMCount}
            orientation={pageLayout.orientation}
            offsets={activePage.templateOffsets}
            legendItems={activePage.legendItems}
            unlocked={templateUnlocked}
            onEditField={(edit) => {
              setEditingTextId(null);
              setEditingTemplateField(edit);
            }}
            onEditLegendItem={(slotIdx) => {
              setEditingTextId(null);
              setEditingTemplateField(null);
              setEditingLegendSlot(slotIdx);
            }}
            onOffsetChange={updateTemplateOffset}
          />
        </Layer>

        {/* Optional Snap Grid Layer (hidden on export/print) */}
        <Layer name="grid-layer" listening={false}>
          {gridLines}
        </Layer>

        {/* Objects Layer (grouped & ordered by page layerOrder, hard-clipped to working area) */}
        <Layer
          name="objects-layer"
          clipX={DRAW_AREA.x}
          clipY={DRAW_AREA.y}
          clipWidth={DRAW_AREA.width}
          clipHeight={DRAW_AREA.height}
        >
          {activePage.traceImage && (
            <TraceImageNode
              trace={activePage.traceImage}
              onChange={updateTraceImage}
            />
          )}
          {getOrderedObjectsForPage(activePage).map((obj) => {
            const gState = getLayerGroupState(activePage, getObjectLayerGroup(obj));
            const effectiveObj =
              gState.visible && !gState.locked
                ? obj
                : {
                    ...obj,
                    visible: obj.visible && gState.visible,
                    locked: obj.locked || gState.locked,
                  };
            const flipAbove =
              obj.type === 'symbol'
                ? shouldFlipSymbolLabelAbove(obj, activePage.objects)
                : false;
            const sCount =
              obj.type === 'symbol' &&
              obj.symbolKind === 'settlement' &&
              showSettlementCountsOnMap &&
              activeSettlementCountMap.has(obj.id)
                ? String(activeSettlementCountMap.get(obj.id))
                : undefined;
            return (
              <MapObjectNode
                key={obj.id}
                obj={effectiveObj}
                isSelected={selectedIds.includes(obj.id)}
                isSingleSelected={selectedIds.length === 1 && selectedIds[0] === obj.id}
                isSelectMode={toolMode === 'SELECT'}
                isEditingText={editingTextId === obj.id}
                onSelect={handleSelectObject}
                onDoubleInteract={handleDoubleInteract}
                onDragStart={handleObjDragStart}
                onDragMove={handleObjDragMove}
                onDragEnd={handleObjDragEnd}
                onTransformEnd={handleObjTransformEnd}
                onContextMenu={handleObjContextMenu}
                onVertexDrag={handleVertexDrag}
                onVertexInsert={handleVertexInsert}
                onVertexDelete={handleVertexDelete}
                onDeleteFootprint={handleDeleteFootprint}
                flipLabelAbove={flipAbove}
                settlementCountLabel={sCount}
              />
            );
          })}
        </Layer>

        {/* Interactive Overlay Layer (Transformer, Selection Box, Guides, Active Drawing) */}
        <Layer name="ui-layer">
          {/* Smart Alignment Guides */}
          {guides.map((g, idx) =>
            g.orientation === 'V' ? (
              <Line
                key={idx}
                points={[g.pos, 0, g.pos, PAGE_HEIGHT]}
                stroke="#2563eb"
                strokeWidth={0.9}
                dash={[4, 3]}
                listening={false}
              />
            ) : (
              <Line
                key={idx}
                points={[0, g.pos, PAGE_WIDTH, g.pos]}
                stroke="#2563eb"
                strokeWidth={0.9}
                dash={[4, 3]}
                listening={false}
              />
            )
          )}

          {/* Active Drawing Previews (clipped strictly inside DRAW_AREA) */}
          <Group
            clipX={DRAW_AREA.x}
            clipY={DRAW_AREA.y}
            clipWidth={DRAW_AREA.width}
            clipHeight={DRAW_AREA.height}
            listening={false}
          >
            {/* Active Multi-Point Line Preview */}
            {previewLinePoints.length >= 2 && (
              <Group listening={false}>
                {isLinearSymbolLineKind(lineSettings.kind) && previewLinePoints.length >= 4 ? (
                  <LinearSymbolStroke
                    kind={lineSettings.kind}
                    points={previewLinePoints}
                    strokeWidth={lineSettings.strokeWidth}
                    tension={lineSettings.tension}
                    opacity={0.9}
                    listening={false}
                  />
                ) : lineSettings.arrowEnd ? (
                  <Arrow
                    points={previewLinePoints}
                    stroke={lineSettings.stroke}
                    fill={lineSettings.stroke}
                    strokeWidth={lineSettings.strokeWidth}
                    dash={getDashArray(lineSettings.lineStyle, lineSettings.strokeWidth, lineSettings.kind)}
                    pointerAtBeginning={false}
                    pointerAtEnding
                    pointerLength={Math.max(5.5, lineSettings.strokeWidth * 2.2)}
                    pointerWidth={Math.max(5, lineSettings.strokeWidth * 1.85)}
                    tension={lineSettings.tension}
                    opacity={0.85}
                  />
                ) : (
                  <Line
                    points={previewLinePoints}
                    stroke={lineSettings.stroke}
                    strokeWidth={lineSettings.strokeWidth}
                    dash={getDashArray(lineSettings.lineStyle, lineSettings.strokeWidth, lineSettings.kind)}
                    tension={lineSettings.tension}
                    lineCap="round"
                    lineJoin="round"
                    opacity={0.85}
                  />
                )}
                {!isLinearSymbolLineKind(lineSettings.kind) &&
                  lineSettings.kind !== 'double_arrow' &&
                  lineSettings.arrowStart &&
                  (() => {
                    const chevron = computeStartChevronPoints(
                      previewLinePoints,
                      lineSettings.strokeWidth
                    );
                    return chevron ? (
                      <Line
                        points={chevron}
                        stroke={lineSettings.stroke}
                        strokeWidth={Math.max(1.8, lineSettings.strokeWidth * 0.9)}
                        lineCap="round"
                        lineJoin="round"
                        opacity={0.85}
                        listening={false}
                      />
                    ) : null;
                  })()}
                {drawingLinePoints.map((_, idx) =>
                  idx % 2 === 0 ? (
                    <Circle
                      key={idx}
                      x={drawingLinePoints[idx]}
                      y={drawingLinePoints[idx + 1]}
                      radius={4}
                      fill="#ffffff"
                      stroke={lineSettings.stroke}
                      strokeWidth={1.8}
                    />
                  ) : null
                )}
              </Group>
            )}

            {/* Active Polygon Preview */}
            {previewPolygonPoints.length >= 2 && (
              <Group listening={false}>
                <Line
                  points={previewPolygonPoints}
                  fill={shapeSettings.fill}
                  stroke={shapeSettings.stroke}
                  strokeWidth={shapeSettings.strokeWidth}
                  opacity={Math.max(0.35, shapeSettings.opacity)}
                  closed={previewPolygonPoints.length >= 6}
                  tension={0.25}
                />
                {drawingPolygonPoints.map((_, idx) =>
                  idx % 2 === 0 ? (
                    <Circle
                      key={idx}
                      x={drawingPolygonPoints[idx]}
                      y={drawingPolygonPoints[idx + 1]}
                      radius={4}
                      fill="#ffffff"
                      stroke={shapeSettings.stroke}
                      strokeWidth={1.8}
                    />
                  ) : null
                )}
              </Group>
            )}

            {/* Active Freehand Preview (Shape Freehand or Blue Arrow / Double Arrow Line) */}
            {freehandPoints && freehandPoints.length >= 4 && (
              toolMode === 'LINE' && lineSettings.kind === 'double_arrow' ? (
                (() => {
                  const tracks = computeDoubleArrowTracks(
                    freehandPoints,
                    lineSettings.strokeWidth
                  );
                  return (
                    <Group listening={false}>
                      <Arrow
                        points={tracks.forward}
                        stroke={lineSettings.stroke}
                        fill={lineSettings.stroke}
                        strokeWidth={lineSettings.strokeWidth}
                        lineCap="round"
                        lineJoin="round"
                        tension={0}
                        pointerAtBeginning={false}
                        pointerAtEnding
                        pointerLength={Math.max(5, lineSettings.strokeWidth * 2.0)}
                        pointerWidth={Math.max(4.6, lineSettings.strokeWidth * 1.75)}
                        listening={false}
                      />
                      <Arrow
                        points={tracks.backward}
                        stroke={lineSettings.stroke}
                        fill={lineSettings.stroke}
                        strokeWidth={lineSettings.strokeWidth}
                        lineCap="round"
                        lineJoin="round"
                        tension={0}
                        pointerAtBeginning={false}
                        pointerAtEnding
                        pointerLength={Math.max(5, lineSettings.strokeWidth * 2.0)}
                        pointerWidth={Math.max(4.6, lineSettings.strokeWidth * 1.75)}
                        listening={false}
                      />
                    </Group>
                  );
                })()
              ) : toolMode === 'LINE' && lineSettings.kind === 'arrow_line' ? (
                <Group listening={false}>
                  {lineSettings.arrowEnd ? (
                    <Arrow
                      points={freehandPoints}
                      stroke={lineSettings.stroke}
                      fill={lineSettings.stroke}
                      strokeWidth={lineSettings.strokeWidth}
                      lineCap="round"
                      lineJoin="round"
                      tension={lineSettings.tension || 0.3}
                      pointerAtBeginning={false}
                      pointerAtEnding
                      pointerLength={Math.max(5.5, lineSettings.strokeWidth * 2.2)}
                      pointerWidth={Math.max(5, lineSettings.strokeWidth * 1.85)}
                      listening={false}
                    />
                  ) : (
                    <Line
                      points={freehandPoints}
                      stroke={lineSettings.stroke}
                      strokeWidth={lineSettings.strokeWidth}
                      lineCap="round"
                      lineJoin="round"
                      tension={lineSettings.tension || 0.3}
                      listening={false}
                    />
                  )}
                  {lineSettings.arrowStart &&
                    (() => {
                      const chevron = computeStartChevronPoints(
                        freehandPoints,
                        lineSettings.strokeWidth
                      );
                      return chevron ? (
                        <Line
                          points={chevron}
                          stroke={lineSettings.stroke}
                          strokeWidth={Math.max(1.8, lineSettings.strokeWidth * 0.9)}
                          lineCap="round"
                          lineJoin="round"
                          listening={false}
                        />
                      ) : null;
                    })()}
                </Group>
              ) : (
                <Line
                  points={freehandPoints}
                  stroke={shapeSettings.stroke}
                  strokeWidth={shapeSettings.strokeWidth}
                  lineCap="round"
                  lineJoin="round"
                  opacity={shapeSettings.opacity}
                  listening={false}
                />
              )
            )}

            {/* Active Drag Shape Preview */}
            {dragShape && (
              <Group listening={false}>
                {activeShapeKind === 'rectangle' && (
                  <Rect
                    x={dragShape.w < 0 ? dragShape.x + dragShape.w : dragShape.x}
                    y={dragShape.h < 0 ? dragShape.y + dragShape.h : dragShape.y}
                    width={Math.abs(dragShape.w)}
                    height={Math.abs(dragShape.h)}
                    fill={shapeSettings.fill}
                    stroke={shapeSettings.stroke}
                    strokeWidth={shapeSettings.strokeWidth}
                    opacity={shapeSettings.opacity}
                  />
                )}
                {activeShapeKind === 'circle' && (
                  <Circle
                    x={dragShape.x + dragShape.w / 2}
                    y={dragShape.y + dragShape.h / 2}
                    radius={Math.max(4, Math.min(Math.abs(dragShape.w), Math.abs(dragShape.h)) / 2)}
                    fill={shapeSettings.fill}
                    stroke={shapeSettings.stroke}
                    strokeWidth={shapeSettings.strokeWidth}
                    opacity={shapeSettings.opacity}
                  />
                )}
                {activeShapeKind === 'ellipse' && (
                  <Ellipse
                    x={dragShape.x + dragShape.w / 2}
                    y={dragShape.y + dragShape.h / 2}
                    radiusX={Math.max(4, Math.abs(dragShape.w) / 2)}
                    radiusY={Math.max(4, Math.abs(dragShape.h) / 2)}
                    fill={shapeSettings.fill}
                    stroke={shapeSettings.stroke}
                    strokeWidth={shapeSettings.strokeWidth}
                    opacity={shapeSettings.opacity}
                  />
                )}
              </Group>
            )}
          </Group>

          {/* Drag Selection Box */}
          {selectionBox.visible && (
            <Rect
              x={Math.min(selectionBox.x1, selectionBox.x2)}
              y={Math.min(selectionBox.y1, selectionBox.y2)}
              width={Math.abs(selectionBox.x2 - selectionBox.x1)}
              height={Math.abs(selectionBox.y2 - selectionBox.y1)}
              fill="rgba(37, 99, 235, 0.14)"
              stroke="#2563eb"
              strokeWidth={1.5}
              dash={[5, 4]}
              listening={false}
            />
          )}

          {/* Area Box Fill Live Preview (Settlement Box + Ghost Numbered Houses) */}
          {(() => {
            const activeBox: AreaFillRect | null = areaFillDrag
              ? {
                  x: Math.min(areaFillDrag.x1, areaFillDrag.x2),
                  y: Math.min(areaFillDrag.y1, areaFillDrag.y2),
                  width: Math.abs(areaFillDrag.x2 - areaFillDrag.x1),
                  height: Math.abs(areaFillDrag.y2 - areaFillDrag.y1),
                  fromRight: areaFillDrag.x2 < areaFillDrag.x1,
                  fromBottom: areaFillDrag.y2 < areaFillDrag.y1,
                  verticalFirst:
                    Math.abs(areaFillDrag.y2 - areaFillDrag.y1) >
                    Math.abs(areaFillDrag.x2 - areaFillDrag.x1),
                }
              : pendingAreaFill;
            if (!activeBox || (activeBox.width < 12 && activeBox.height < 12)) return null;
            const hSize = activePage.houseSettings.size;
            const maxFit = computeAreaFillCapacity(activeBox.width, activeBox.height, hSize);
            const previewCount = pendingAreaFill
              ? Math.min(areaFillCount, maxFit)
              : maxFit;
            const previewPts =
              activeBox.width >= 28 && activeBox.height >= 24
                ? computeAreaFillHousePoints(activeBox, previewCount, hSize, DRAW_AREA)
                : [];
            const startNum = computeNextHouseNumber(activePage);
            const r = Math.max(7, Math.min(13, hSize * 0.4));
            return (
              <Group listening={false}>
                <Rect
                  x={activeBox.x}
                  y={activeBox.y}
                  width={activeBox.width}
                  height={activeBox.height}
                  fill="rgba(29, 86, 168, 0.08)"
                  stroke="#1d56a8"
                  strokeWidth={1.6}
                  dash={[6, 4]}
                  cornerRadius={4}
                />
                {previewPts.map((p, idx) => (
                  <Group key={idx} x={p.x} y={p.y}>
                    <Rect
                      x={-r}
                      y={-r}
                      width={r * 2}
                      height={r * 2}
                      fill="rgba(255, 248, 241, 0.88)"
                      stroke="#b87344"
                      strokeWidth={1.2}
                      cornerRadius={2}
                    />
                    <KonvaText
                      x={-r}
                      y={-r}
                      width={r * 2}
                      height={r * 2}
                      text={String(startNum + idx)}
                      fontSize={Math.max(7, Math.min(10, Math.round(r * 0.9)))}
                      fontStyle="bold"
                      fontFamily="IBM Plex Mono, DM Sans, sans-serif"
                      fill="#92400e"
                      align="center"
                      verticalAlign="middle"
                    />
                  </Group>
                ))}
              </Group>
            );
          })()}

          {/* Resize / Rotate Transformer */}
          <Transformer
            ref={trRef}
            anchorSize={10}
            anchorCornerRadius={2}
            borderStroke="#1d4ed8"
            anchorStroke="#1d4ed8"
            anchorFill="#ffffff"
            rotateEnabled
            boundBoxFunc={(oldBox, newBox) => {
              if (Math.abs(newBox.width) < 12 || Math.abs(newBox.height) < 12) {
                return oldBox;
              }
              return newBox;
            }}
          />
        </Layer>
      </Stage>

      {/* Offscreen Export Stage for multi-page PDF generation */}
      {exportPageState && (() => {
        const exportLayout = getPageLayout(exportPageState.orientation);
        return (
          <div className="fixed -left-[9999px] -top-[9999px] pointer-events-none">
            <Stage ref={exportStageRef} width={exportLayout.width} height={exportLayout.height}>
              <Layer>
                <MasterTemplateLayer
                  fields={exportPageState.fields}
                  autoHouseCount={countHouses(exportPageState)}
                  autoSchMCount={countSchoolsAndMadarsas(exportPageState)}
                  orientation={exportLayout.orientation}
                  offsets={exportPageState.templateOffsets}
                  legendItems={exportPageState.legendItems}
                  unlocked={false}
                  onEditField={() => {}}
                  onOffsetChange={() => {}}
                  isExporting
                />
                <Group
                  clipX={exportLayout.drawArea.x}
                  clipY={exportLayout.drawArea.y}
                  clipWidth={exportLayout.drawArea.width}
                  clipHeight={exportLayout.drawArea.height}
                >
                  {(() => {
                    const expCountMap = new Map<string, number>();
                    if (showSettlementCountsOnMap) {
                      const summary = computeSettlementCounts(exportPageState);
                      for (const entry of summary.entries) {
                        expCountMap.set(entry.settlement.id, entry.count);
                      }
                    }
                    return getOrderedObjectsForPage(exportPageState).map((obj) => {
                      const gState = getLayerGroupState(
                        exportPageState,
                        getObjectLayerGroup(obj)
                      );
                      const effectiveObj = gState.visible ? obj : { ...obj, visible: false };
                      const flipAbove =
                        obj.type === 'symbol'
                          ? shouldFlipSymbolLabelAbove(obj, exportPageState.objects)
                          : false;
                      const sCount =
                        obj.type === 'symbol' &&
                        obj.symbolKind === 'settlement' &&
                        showSettlementCountsOnMap &&
                        expCountMap.has(obj.id)
                          ? String(expCountMap.get(obj.id))
                          : undefined;
                      return (
                        <MapObjectNode
                          key={obj.id}
                          obj={effectiveObj}
                          isSelected={false}
                          isSingleSelected={false}
                          isSelectMode={false}
                          isEditingText={false}
                          onSelect={() => {}}
                          onDoubleInteract={() => {}}
                          onDragStart={() => {}}
                          onDragMove={() => {}}
                          onDragEnd={() => {}}
                          onTransformEnd={() => {}}
                          onContextMenu={() => {}}
                          onVertexDrag={() => {}}
                          flipLabelAbove={flipAbove}
                          settlementCountLabel={sCount}
                        />
                      );
                    });
                  })()}
                </Group>
              </Layer>
            </Stage>
          </div>
        );
      })()}

      {/* Floating segmented zoom control (+ | Fit | −) */}
      <div
        style={{
          bottom: 'calc(12px + var(--mobile-tray-h, 0px))',
          left: 'calc(12px + var(--mobile-tray-w, 0px))',
        }}
        className={`${
          editingTextObj || editingTemplateField ? 'compact-tools:hidden ' : ''
        }absolute z-30 flex items-center bg-white/95 backdrop-blur-sm border border-slate-200 rounded-full shadow-md divide-x divide-slate-200 overflow-hidden no-print transition-[bottom,left] duration-150`}
      >
        <button
          type="button"
          onClick={() => zoomAtCenter(1.22)}
          disabled={zoom >= 3.99}
          aria-label="Zoom in"
          className="w-11 h-10 flex items-center justify-center text-slate-800 hover:bg-slate-100 active:bg-slate-200 disabled:text-slate-300 disabled:hover:bg-transparent cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4 stroke-[2.2]" />
        </button>
        <button
          type="button"
          onClick={fitToScreen}
          className="px-3.5 h-10 flex items-center justify-center text-xs font-semibold text-slate-800 hover:bg-slate-100 active:bg-slate-200 cursor-pointer transition-colors"
        >
          Fit
        </button>
        <button
          type="button"
          onClick={() => zoomAtCenter(1 / 1.22)}
          disabled={zoom <= 0.251}
          aria-label="Zoom out"
          className="w-11 h-10 flex items-center justify-center text-slate-800 hover:bg-slate-100 active:bg-slate-200 disabled:text-slate-300 disabled:hover:bg-transparent cursor-pointer transition-colors"
        >
          <Minus className="w-4 h-4 stroke-[2.2]" />
        </button>
      </div>

      {/* Floating Area Box Fill Confirmation Popup */}
      {pendingAreaFill && (() => {
        const hSize = activePage.houseSettings.size;
        const maxFit = computeAreaFillCapacity(
          pendingAreaFill.width,
          pendingAreaFill.height,
          hSize
        );
        const safeCount = Math.max(1, Math.min(maxFit, areaFillCount));
        const presets = computeAreaFillPresets(maxFit);
        const startNum = computeNextHouseNumber(activePage);
        const boxCenterX = (pendingAreaFill.x + pendingAreaFill.width / 2) * zoom + panX;
        const boxBottomY = (pendingAreaFill.y + pendingAreaFill.height) * zoom + panY;
        const boxTopY = pendingAreaFill.y * zoom + panY;
        const popW = 248;
        const popH = 104;
        const left = Math.max(8, Math.min(boxCenterX - popW / 2, viewportSize.width - popW - 8));
        const top =
          boxBottomY + 12 + popH <= viewportSize.height - 8
            ? boxBottomY + 12
            : Math.max(8, boxTopY - popH - 12);
        return (
          <div
            className="absolute z-30 no-print bg-white border border-slate-300 rounded-xl shadow-xl p-2.5 w-[248px]"
            style={{ left, top }}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-800">
                Fill Area · #{startNum}–{startNum + safeCount - 1}
              </span>
              <span className="text-[10px] text-slate-500 ml-auto mr-1.5 tabular-nums">
                max {maxFit}
              </span>
              <button
                type="button"
                onClick={() => setPendingAreaFill(null)}
                aria-label="Cancel area fill"
                className="p-0.5 rounded hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div
              className="grid gap-1 mb-2"
              style={{ gridTemplateColumns: `repeat(${presets.length}, minmax(0, 1fr))` }}
            >
              {presets.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setAreaFillCount(n)}
                  className={`py-1 rounded-md text-xs font-bold border cursor-pointer transition-colors ${
                    safeCount === n
                      ? 'bg-blue-700 border-blue-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-blue-50'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <div className="flex items-center rounded-md border border-slate-200 bg-slate-50 overflow-hidden shrink-0">
                <button
                  type="button"
                  onClick={() => setAreaFillCount((c) => Math.max(1, Math.min(maxFit, c) - 1))}
                  disabled={safeCount <= 1}
                  className="px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                >
                  −
                </button>
                <span className="px-2 text-xs font-bold text-slate-900 tabular-nums min-w-[28px] text-center">
                  {safeCount}
                </span>
                <button
                  type="button"
                  onClick={() => setAreaFillCount((c) => Math.min(maxFit, c + 1))}
                  disabled={safeCount >= maxFit}
                  className="px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  const pts = computeAreaFillHousePoints(
                    pendingAreaFill,
                    safeCount,
                    hSize,
                    DRAW_AREA
                  );
                  const created = addHousesBatchAt(pts, true);
                  setPendingAreaFill(null);
                  if (created.length > 0) {
                    const first = created[0].houseNumber;
                    const last = created[created.length - 1].houseNumber;
                    showToast(`Placed ${created.length} houses (#${first}–#${last})`);
                  }
                }}
                className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Place {safeCount}
              </button>
            </div>
          </div>
        );
      })()}

      {/* Floating icon-only controls while drawing multi-point line or polygon: X (red cancel), Undo (orange remove last point), ✓ (green finish) */}
      {(drawingLinePoints.length >= 2 || drawingPolygonPoints.length >= 2) && (
        <div
          style={{
            bottom: 'calc(12px + var(--mobile-tray-h, 0px))',
          }}
          className="absolute right-3 z-30 flex items-center gap-0.5 bg-white/95 backdrop-blur-md border border-slate-200/90 p-1 rounded-full shadow-lg divide-x divide-slate-100 no-print transition-[bottom] duration-150"
        >
          <button
            type="button"
            onClick={() => {
              drawingLinePointsRef.current = [];
              isDraggingLineRef.current = false;
              lineDragStartPtRef.current = null;
              lineDragMovedRef.current = false;
              lastLineDragPtRef.current = null;
              setDrawingLinePoints([]);
              setDrawingPolygonPoints([]);
              setHoverPoint(null);
            }}
            className="flex items-center justify-center w-9 h-9 rounded-full hover:bg-red-50 active:bg-red-100 text-red-600 cursor-pointer transition-colors shrink-0"
            title="Cancel"
            aria-label="Cancel drawing"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (drawingLinePointsRef.current.length >= 2) {
                const next = drawingLinePointsRef.current.slice(0, -2);
                drawingLinePointsRef.current = next;
                isDraggingLineRef.current = false;
                lineDragStartPtRef.current = null;
                lineDragMovedRef.current = false;
                lastLineDragPtRef.current = null;
                setDrawingLinePoints(next);
                setHoverPoint(null);
              } else if (drawingPolygonPoints.length >= 2) {
                const next = drawingPolygonPoints.slice(0, -2);
                setDrawingPolygonPoints(next);
                setHoverPoint(null);
              }
            }}
            className="flex items-center justify-center w-9 h-9 rounded-full hover:bg-orange-50 active:bg-orange-100 text-orange-500 cursor-pointer transition-colors shrink-0"
            title="Undo last point"
            aria-label="Undo last point"
          >
            <Undo2 className="w-5 h-5 stroke-[2.4]" />
          </button>
          <button
            type="button"
            disabled={
              drawingLinePoints.length >= 2
                ? drawingLinePoints.length < 4
                : drawingPolygonPoints.length < 6
            }
            onClick={drawingLinePoints.length >= 2 ? finishActiveLine : finishActivePolygon}
            className="flex items-center justify-center w-9 h-9 rounded-full hover:bg-emerald-50 active:bg-emerald-100 disabled:opacity-35 disabled:pointer-events-none text-emerald-600 cursor-pointer transition-colors shrink-0"
            title="Finish"
            aria-label="Finish drawing"
          >
            <Check className="w-5 h-5 stroke-[2.75]" />
          </button>
        </div>
      )}

      {/* Inline Text Editor Overlay (Supports English, Urdu, Sindhi & Mobile Keyboard) */}
      {editingTextObj && (() => {
        const isRtl =
          editingTextObj.direction === 'rtl' || RTL_SCRIPT_RE.test(editingTextObj.text);
        const editorFont = resolveTextFontFamily(editingTextObj.fontFamily, isRtl);
        const editorWidth = Math.max(150, Math.min(280, editingTextObj.width * zoom));
        const maxLeft =
          viewportSize.width > 0
            ? Math.max(8, viewportSize.width - editorWidth - 12)
            : Infinity;
        const maxTop =
          viewportSize.height > 0 ? Math.max(8, viewportSize.height - 95) : Infinity;
        const editorLeft = Math.min(maxLeft, Math.max(8, editingTextObj.x * zoom + panX));
        const editorTop = Math.min(maxTop, Math.max(8, editingTextObj.y * zoom + panY));
        const applyAutoScript = (val: string) => {
          const hasRtl = RTL_SCRIPT_RE.test(val);
          const hasLatin = /[A-Za-z]/.test(val);
          let nextDir = editingTextObj.direction;
          let nextFont = editorFont;
          let nextAlign = editingTextObj.align;
          let nextLang = editingTextObj.language;
          if (hasRtl) {
            nextDir = 'rtl';
            nextFont = resolveTextFontFamily(editingTextObj.fontFamily, true);
            if (!nextFont.includes('Arabic') && !nextFont.includes('Tahoma')) {
              nextFont = UPRIGHT_RTL_FONT;
            }
            if (nextAlign === 'left') nextAlign = 'right';
            if (!nextLang || nextLang === 'en') nextLang = 'ur';
          } else if (hasLatin) {
            nextDir = 'ltr';
            if (
              editingTextObj.fontFamily.includes('Arabic') ||
              editingTextObj.fontFamily.includes('Nastaliq') ||
              editingTextObj.fontFamily.includes('Tahoma')
            ) {
              nextFont = LATIN_FONT;
            }
            if (nextAlign === 'right') nextAlign = 'left';
            nextLang = 'en';
          }
          updateObject(
            editingTextObj.id,
            {
              text: val,
              direction: nextDir,
              fontFamily: nextFont,
              align: nextAlign,
              language: nextLang,
            },
            false
          );
        };
        return (
        <div
          className="absolute z-30 no-print"
          style={{
            left: editorLeft,
            top: editorTop,
          }}
        >
          <textarea
            ref={textInputRef}
            dir={isRtl ? 'rtl' : 'ltr'}
            autoCapitalize="words"
            value={editingTextObj.text}
            placeholder={
              editingTextObj.language === 'sd'
                ? 'هتي لکو...'
                : editingTextObj.direction === 'rtl'
                  ? 'یہاں لکھیں...'
                  : 'Type text...'
            }
            onChange={(e) => {
              const target = e.currentTarget;
              const rawVal = target.value;
              const isComposing = (e.nativeEvent as InputEvent).isComposing;
              if (isComposing) {
                applyAutoScript(rawVal);
              } else {
                applyCapitalizeWithCursor(target, rawVal, applyAutoScript);
              }
            }}
            onCompositionEnd={(e) => {
              const target = e.currentTarget;
              applyCapitalizeWithCursor(target, target.value, applyAutoScript);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                commitTextEdit();
              } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                commitTextEdit();
              }
            }}
            onBlur={commitTextEdit}
            style={{
              fontSize: `${Math.max(13, editingTextObj.fontSize * zoom)}px`,
              fontFamily: editorFont,
              fontWeight: editingTextObj.fontStyle.includes('bold') ? 700 : 400,
              fontStyle: editingTextObj.fontStyle.includes('italic') ? 'italic' : 'normal',
              color: editingTextObj.fill,
              backgroundColor: editingTextObj.showBackground
                ? editingTextObj.backgroundColor || '#ffffff'
                : 'rgba(255, 255, 255, 0.95)',
              width: `${Math.max(150, editingTextObj.width * zoom)}px`,
              minHeight: `${Math.max(38, editingTextObj.fontSize * zoom * 2.1)}px`,
              textAlign: isRtl ? 'right' : editingTextObj.align,
              lineHeight: isRtl ? 1.45 : 1.3,
            }}
            className="border-2 border-blue-600 rounded px-2 py-1 shadow-lg outline-none resize"
          />
        </div>
        );
      })()}

      {/* Inline Symbol Label Editor Overlay (Team, AIC, School, TSC, Settlement) */}
      {editingTeamSymbolObj && (() => {
        const kind = editingTeamSymbolObj.symbolKind;
        const isAicBadge = kind === 'aic_point';
        const isTeamBadge = kind === 'transit_point';
        const isBadge = isAicBadge || isTeamBadge;
        const defaultPrefix = isAicBadge ? 'AIC-' : isTeamBadge ? 'T-' : '';
        const metaConfig =
          kind === 'aic_point'
            ? {
                title: 'AIC #',
                placeholder: 'AIC-1, AIC-2',
                border: 'border-orange-600',
                titleText: 'text-orange-700',
                inputText: 'text-orange-700 focus:border-orange-600',
                btn: 'bg-orange-600 hover:bg-orange-700',
                widthClass: 'w-24',
                popupWidth: 205,
              }
            : kind === 'transit_point'
              ? {
                  title: 'Team #',
                  placeholder: 'T-1, T-2',
                  border: 'border-teal-600',
                  titleText: 'text-teal-700',
                  inputText: 'text-blue-700 focus:border-teal-600',
                  btn: 'bg-teal-600 hover:bg-teal-700',
                  widthClass: 'w-24',
                  popupWidth: 210,
                }
              : kind === 'school'
                ? {
                    title: 'School',
                    placeholder: 'School name...',
                    border: 'border-blue-600',
                    titleText: 'text-blue-700',
                    inputText: 'text-slate-900 focus:border-blue-600',
                    btn: 'bg-blue-600 hover:bg-blue-700',
                    widthClass: 'w-36',
                    popupWidth: 250,
                  }
                : kind === 'health_facility'
                  ? {
                      title: 'TSC',
                      placeholder: 'TSC name...',
                      border: 'border-emerald-600',
                      titleText: 'text-emerald-700',
                      inputText: 'text-slate-900 focus:border-emerald-600',
                      btn: 'bg-emerald-600 hover:bg-emerald-700',
                      widthClass: 'w-36',
                      popupWidth: 240,
                    }
                  : {
                      title: 'Settlement',
                      placeholder: 'Settlement name...',
                      border: 'border-indigo-600',
                      titleText: 'text-indigo-700',
                      inputText: 'text-slate-900 focus:border-indigo-600',
                      btn: 'bg-indigo-600 hover:bg-indigo-700',
                      widthClass: 'w-36',
                      popupWidth: 270,
                    };

        const finishEdit = () => {
          const raw = (editingTeamSymbolObj.label || '').trim();
          if (isBadge && raw === defaultPrefix) {
            updateObject(editingTeamSymbolObj.id, { label: '' }, false);
          } else if (!isBadge && !raw) {
            updateObject(editingTeamSymbolObj.id, { label: '' }, false);
          }
          setEditingSymbolId(null);
        };

        const applyLabelUpdate = (val: string) => {
          const isUrdu = /[\u0600-\u06FF\u0750-\u077F]/.test(val);
          updateObject(
            editingTeamSymbolObj.id,
            {
              label: val,
              labelDirection: isUrdu ? 'rtl' : 'ltr',
            },
            false
          );
        };

        const maxLeft =
          viewportSize.width > 0
            ? Math.max(8, viewportSize.width - metaConfig.popupWidth - 8)
            : Infinity;
        const maxTop =
          viewportSize.height > 0 ? Math.max(8, viewportSize.height - 64) : Infinity;

        return (
          <div
            className="absolute z-30 no-print"
            style={{
              left: Math.min(
                maxLeft,
                Math.max(8, editingTeamSymbolObj.x * zoom + panX - metaConfig.popupWidth / 2)
              ),
              top: Math.min(maxTop, Math.max(8, editingTeamSymbolObj.y * zoom + panY + 22)),
            }}
          >
            <div
              className={`flex items-center gap-1 bg-white border-2 rounded-lg shadow-xl p-1 ${metaConfig.border}`}
            >
              <span
                className={`text-[10px] font-bold px-1 whitespace-nowrap ${metaConfig.titleText}`}
              >
                {metaConfig.title}
              </span>
              <input
                ref={symbolInputRef}
                type="text"
                dir={editingTeamSymbolObj.labelDirection || 'ltr'}
                autoCapitalize="words"
                value={editingTeamSymbolObj.label ?? defaultPrefix}
                placeholder={metaConfig.placeholder}
                onChange={(e) => {
                  const target = e.currentTarget;
                  if ((e.nativeEvent as InputEvent).isComposing) {
                    applyLabelUpdate(target.value);
                  } else {
                    applyCapitalizeWithCursor(target, target.value, applyLabelUpdate);
                  }
                }}
                onCompositionEnd={(e) => {
                  const target = e.currentTarget;
                  applyCapitalizeWithCursor(target, target.value, applyLabelUpdate);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === 'Escape') {
                    finishEdit();
                  }
                }}
                onBlur={finishEdit}
                className={`${metaConfig.widthClass} px-2 py-1 text-xs font-bold bg-slate-50 rounded outline-none border border-slate-200 ${metaConfig.inputText}`}
              />
              <button
                type="button"
                onTouchStart={(e) => e.preventDefault()}
                onMouseDown={(e) => {
                  e.preventDefault();
                  finishEdit();
                }}
                className={`px-2 py-1 text-[11px] font-semibold text-white rounded cursor-pointer ${metaConfig.btn}`}
              >
                OK
              </button>
            </div>
          </div>
        );
      })()}

      {/* Inline Template Field Editor Overlay */}
      {editingTemplateField && editingTemplateField.field === 'direction' && (
        <>
          <div
            className="fixed inset-0 z-20 no-print"
            onMouseDown={() => setEditingTemplateField(null)}
            onTouchStart={() => setEditingTemplateField(null)}
          />
          <div
            className="absolute z-30 no-print"
            style={{
              left: Math.max(
                8,
                Math.min(
                  editingTemplateField.rect.x * zoom + panX - 180,
                  viewportSize.width - 248
                )
              ),
              top: Math.max(
                8,
                Math.min(
                  editingTemplateField.rect.y * zoom + panY,
                  viewportSize.height - 92
                )
              ),
            }}
          >
            <div className="w-[238px] bg-white border-2 border-blue-700 rounded-lg shadow-xl p-2">
              <div className="text-[11px] font-bold text-slate-600 mb-1.5 px-0.5">
                Map Direction
              </div>
              <div className="grid grid-cols-4 gap-1">
                {DIRECTION_OPTIONS.map((opt) => {
                  const active = (activePage.fields.direction || 'N') === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        updateTemplateField('direction', opt.value);
                        setEditingTemplateField(null);
                      }}
                      className={`px-1 py-1.5 rounded border text-center cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#24457c] border-[#1d3c78] text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-blue-50 hover:border-blue-300'
                      }`}
                    >
                      <div className="text-xs font-bold leading-none">{opt.value}</div>
                      <div className="text-[9px] font-medium mt-0.5 opacity-90">
                        {opt.label}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}

      {editingTemplateField && editingTemplateField.field !== 'direction' && (
        <div
          className="absolute z-30 no-print"
          style={{
            left: Math.max(
              8,
              Math.min(
                editingTemplateField.rect.x * zoom + panX,
                viewportSize.width - (editingTemplateField.field === 'aic' ? 280 : 240)
              )
            ),
            top: Math.max(8, editingTemplateField.rect.y * zoom + panY),
          }}
        >
          <div
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setEditingTemplateField(null);
              }
            }}
            className="flex items-center gap-1 bg-white border-2 border-blue-700 rounded shadow-xl p-1"
          >
            {editingTemplateField.field === 'aic' ? (
              <>
                <span className="text-[10px] font-semibold text-slate-500 pl-1 whitespace-nowrap">
                  AIC-
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={activePage.fields.aicNo || ''}
                  placeholder="2"
                  onChange={(e) =>
                    updateTemplateField(
                      'aicNo',
                      e.currentTarget.value.replace(/^[-:\s]+/, '')
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === 'Escape') {
                      setEditingTemplateField(null);
                    }
                  }}
                  className="w-10 px-1.5 py-1 text-xs font-semibold text-slate-900 bg-slate-50 rounded outline-none border border-slate-200 focus:border-blue-500 text-center"
                />
                <input
                  ref={templateInputRef}
                  type="text"
                  autoCapitalize="words"
                  value={activePage.fields.aic || ''}
                  placeholder="Area In-Charge Name"
                  onChange={(e) => {
                    const target = e.currentTarget;
                    if ((e.nativeEvent as InputEvent).isComposing) {
                      updateTemplateField('aic', target.value);
                    } else {
                      applyCapitalizeWithCursor(target, target.value, (val) =>
                        updateTemplateField('aic', val)
                      );
                    }
                  }}
                  onCompositionEnd={(e) => {
                    const target = e.currentTarget;
                    applyCapitalizeWithCursor(target, target.value, (val) =>
                      updateTemplateField('aic', val)
                    );
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === 'Escape') {
                      setEditingTemplateField(null);
                    }
                  }}
                  className="w-36 px-2 py-1 text-xs font-semibold text-slate-900 bg-slate-50 rounded outline-none border border-slate-200 focus:border-blue-500"
                />
              </>
            ) : (
              (() => {
                const isNumericField =
                  editingTemplateField.field === 'teamNo' ||
                  editingTemplateField.field === 'dayNo' ||
                  editingTemplateField.field === 'housesOverride' ||
                  editingTemplateField.field === 'schM';
                return (
                  <>
                    <span className="text-[10px] font-semibold text-slate-500 px-1 whitespace-nowrap">
                      {editingTemplateField.label}
                    </span>
                    <input
                      ref={templateInputRef}
                      type="text"
                      inputMode={isNumericField ? 'numeric' : 'text'}
                      pattern={isNumericField ? '[0-9]*' : undefined}
                      autoCapitalize={isNumericField ? 'none' : 'words'}
                      value={
                        activePage.fields[editingTemplateField.field as keyof TemplateFields] ||
                        ''
                      }
                      placeholder={
                        editingTemplateField.field === 'housesOverride'
                          ? `Auto (${autoHouseCount})`
                          : 'Enter value'
                      }
                      onChange={(e) => {
                        const target = e.currentTarget;
                        const field = editingTemplateField.field as keyof TemplateFields;
                        const scope = field === 'villageName' ? 'page' : undefined;
                        if (isNumericField) {
                          updateTemplateField(field, target.value.replace(/\D+/g, ''), scope);
                          return;
                        }
                        if ((e.nativeEvent as InputEvent).isComposing) {
                          updateTemplateField(field, target.value, scope);
                        } else {
                          applyCapitalizeWithCursor(target, target.value, (val) =>
                            updateTemplateField(field, val, scope)
                          );
                        }
                      }}
                      onCompositionEnd={(e) => {
                        if (isNumericField) return;
                        const target = e.currentTarget;
                        const field = editingTemplateField.field as keyof TemplateFields;
                        const scope = field === 'villageName' ? 'page' : undefined;
                        applyCapitalizeWithCursor(target, target.value, (val) =>
                          updateTemplateField(field, val, scope)
                        );
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === 'Escape') {
                          setEditingTemplateField(null);
                        }
                      }}
                      className="w-40 px-2 py-1 text-xs font-semibold text-slate-900 bg-slate-50 rounded outline-none border border-slate-200 focus:border-blue-500"
                    />
                    {editingTemplateField.field === 'housesOverride' &&
                      activePage.fields.housesOverride !== '' && (
                        <button
                          onMouseDown={(e) => {
                            e.preventDefault();
                            updateTemplateField('housesOverride', '');
                            setEditingTemplateField(null);
                          }}
                          className="px-1.5 py-1 text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                        >
                          Auto
                        </button>
                      )}
                  </>
                );
              })()
            )}
          </div>
        </div>
      )}
    </div>
  );
});

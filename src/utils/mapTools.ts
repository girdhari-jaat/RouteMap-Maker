import {
  UNIQUE_PAGE_SYMBOLS,
  getAutoCvsLabel,
  getPageLayout,
  getPageOrientation,
} from '../constants/template';
import {
  HouseObject,
  LineObject,
  MapObject,
  MapPage,
  RouteMapProject,
  SymbolObject,
} from '../types/map';

export type ValidationSeverity = 'error' | 'warning';

export interface ValidationIssue {
  id: string;
  severity: ValidationSeverity;
  pageId: string;
  pageName: string;
  message: string;
}

export interface SettlementCountEntry {
  settlement: SymbolObject;
  name: string;
  count: number;
  houseNumbers: number[];
}

export interface SettlementCountSummary {
  entries: SettlementCountEntry[];
  totalHouses: number;
  unassignedCount: number;
}

export interface RectBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * Validates a single map page before PNG/PDF/SVG/Print export.
 */
export function validateMapPage(page: MapPage): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const pageName = page.name || 'Page';
  const layout = getPageLayout(getPageOrientation(page));
  const da = layout.drawArea;

  const push = (severity: ValidationSeverity, code: string, message: string) => {
    issues.push({
      id: `${page.id}-${code}`,
      severity,
      pageId: page.id,
      pageName,
      message,
    });
  };

  if (page.objects.length === 0) {
    push('warning', 'blank', 'Page is blank (no map items drawn)');
    return issues;
  }

  // Template metadata checks
  if (!page.fields.uc?.trim()) {
    push('warning', 'missing-uc', 'U.C number is missing');
  }
  if (!page.fields.teamNo?.trim()) {
    push('warning', 'missing-team', 'Team No is missing');
  }
  if (!page.fields.villageName?.trim()) {
    push('warning', 'missing-village', 'Village / Area name is missing');
  }

  // Unique-per-page symbol checks (CVS, TSC, Start House, End House)
  const symbolCounts = new Map<string, number>();
  for (const obj of page.objects) {
    if (obj.type === 'symbol' && UNIQUE_PAGE_SYMBOLS[obj.symbolKind]) {
      symbolCounts.set(obj.symbolKind, (symbolCounts.get(obj.symbolKind) || 0) + 1);
    }
  }
  for (const [kind, label] of Object.entries(UNIQUE_PAGE_SYMBOLS)) {
    const count = symbolCounts.get(kind) || 0;
    if (count > 1 && label) {
      push(
        'error',
        `dup-sym-${kind}`,
        `Multiple ${label} symbols (${count}) on page — only 1 allowed`
      );
    }
  }
  const cvsSymbol = page.objects.find(
    (o): o is SymbolObject => o.type === 'symbol' && o.symbolKind === 'cvs'
  );
  if (cvsSymbol && !cvsSymbol.label?.trim() && !getAutoCvsLabel(page.fields)) {
    push('warning', 'cvs-no-label', 'CVS symbol has no label (fill CVS or End House in Page Info)');
  }

  const houses = page.objects.filter((o): o is HouseObject => o.type === 'house');
  if (houses.length === 0) {
    push('warning', 'no-houses', 'No houses placed on this page');
    return issues;
  }

  // Duplicate house numbers
  const numCounts = new Map<number, number>();
  for (const h of houses) {
    numCounts.set(h.houseNumber, (numCounts.get(h.houseNumber) || 0) + 1);
  }
  const duplicates = Array.from(numCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([num]) => num)
    .sort((a, b) => a - b);
  if (duplicates.length > 0) {
    const sample = duplicates.slice(0, 6).join(', ');
    const more = duplicates.length > 6 ? ` +${duplicates.length - 6} more` : '';
    push('error', 'dup-houses', `Duplicate house number(s): #${sample}${more}`);
  }

  // Missing sequence numbers
  const uniqueNums = Array.from(numCounts.keys()).sort((a, b) => a - b);
  const minNum = uniqueNums[0];
  const maxNum = uniqueNums[uniqueNums.length - 1];
  if (maxNum - minNum <= 500) {
    const numSet = new Set(uniqueNums);
    const missing: number[] = [];
    for (let n = minNum; n <= maxNum; n += 1) {
      if (!numSet.has(n)) missing.push(n);
    }
    if (missing.length > 0) {
      const sample = missing.slice(0, 6).join(', ');
      const more = missing.length > 6 ? ` +${missing.length - 6} more` : '';
      push('warning', 'missing-seq', `Missing house sequence number(s): #${sample}${more}`);
    }
  }

  // Start / End / CVS house checks
  const startHouses = houses.filter((h) => h.status === 'start');
  const endHouses = houses.filter((h) => h.status === 'end');
  const cvsHouses = houses.filter((h) => h.status === 'cvs');
  if (startHouses.length > 1) {
    push('error', 'dup-start', `Multiple Start Houses (${startHouses.length}) marked — only 1 allowed`);
  }
  if (endHouses.length > 1) {
    push('error', 'dup-end', `Multiple End Houses (${endHouses.length}) marked — only 1 allowed`);
  }
  if (cvsHouses.length > 1) {
    push('error', 'dup-cvs-house', `Multiple CVS houses (${cvsHouses.length}) marked — only 1 allowed`);
  }
  if (houses.length >= 2) {
    if (startHouses.length === 0) {
      push('warning', 'no-start', 'No Start House marked');
    }
    if (endHouses.length === 0) {
      push('warning', 'no-end', 'No End House marked');
    }
  }

  // Out-of-bounds houses check
  const outOfBounds = houses.filter((h) => {
    const pad = Math.min(4, h.size * 0.15);
    return (
      h.x - pad < da.x ||
      h.x + pad > da.x + da.width ||
      h.y - pad < da.y ||
      h.y + pad > da.y + da.height
    );
  });
  if (outOfBounds.length > 0) {
    push(
      'error',
      'oob-houses',
      `${outOfBounds.length} house${outOfBounds.length > 1 ? 's' : ''} outside drawing area`
    );
  }

  return issues;
}

/**
 * Validates either the active page or all pages in a project before export.
 */
export function validateProjectForExport(
  project: RouteMapProject,
  scope: 'page' | 'project'
): ValidationIssue[] {
  if (scope === 'page') {
    const active =
      project.pages.find((p) => p.id === project.activePageId) || project.pages[0];
    return active ? validateMapPage(active) : [];
  }
  const all: ValidationIssue[] = [];
  for (const page of project.pages) {
    // Skip untouched blank secondary pages when exporting multi-page PDF if another page has content
    const hasAnyNonBlank = project.pages.some((p) => p.objects.length > 0);
    if (hasAnyNonBlank && page.objects.length === 0) {
      all.push({
        id: `${page.id}-blank-skip`,
        severity: 'warning',
        pageId: page.id,
        pageName: page.name || 'Page',
        message: 'Page is blank (will print as an empty template sheet)',
      });
      continue;
    }
    all.push(...validateMapPage(page));
  }
  return all;
}

/**
 * Assigns each house on the page to its nearest Settlement symbol (Voronoi clustering).
 */
export function computeSettlementCounts(page: MapPage): SettlementCountSummary {
  const houses = page.objects
    .filter((o): o is HouseObject => o.type === 'house')
    .sort((a, b) => a.houseNumber - b.houseNumber);
  const settlements = page.objects.filter(
    (o): o is SymbolObject => o.type === 'symbol' && o.symbolKind === 'settlement'
  );

  if (settlements.length === 0) {
    return {
      entries: [],
      totalHouses: houses.length,
      unassignedCount: houses.length,
    };
  }

  const buckets = new Map<string, number[]>();
  for (const s of settlements) {
    buckets.set(s.id, []);
  }

  for (const h of houses) {
    let bestId = settlements[0].id;
    let bestDistSq = Infinity;
    for (const s of settlements) {
      const dx = h.x - s.x;
      const dy = h.y - s.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestId = s.id;
      }
    }
    buckets.get(bestId)!.push(h.houseNumber);
  }

  const entries: SettlementCountEntry[] = settlements.map((s, idx) => {
    const nums = buckets.get(s.id) || [];
    const trimmed = (s.label || '').trim();
    return {
      settlement: s,
      name: trimmed || `Settlement ${idx + 1}`,
      count: nums.length,
      houseNumbers: nums,
    };
  });

  return {
    entries,
    totalHouses: houses.length,
    unassignedCount: 0,
  };
}

/**
 * Formats an array of house numbers into compact ranges (e.g. "1–5, 7, 9–12").
 */
export function formatHouseRanges(nums: number[]): string {
  if (nums.length === 0) return '—';
  const sorted = Array.from(new Set(nums)).sort((a, b) => a - b);
  const parts: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i < sorted.length; i += 1) {
    const cur = sorted[i];
    if (cur === prev + 1) {
      prev = cur;
    } else {
      parts.push(start === prev ? `${start}` : `${start}–${prev}`);
      start = cur;
      prev = cur;
    }
  }
  parts.push(start === prev ? `${start}` : `${start}–${prev}`);
  return parts.join(', ');
}

/**
 * Finds the nearest road or street segment within `maxDist` and offsets the
 * house cleanly beside the line on whichever side the user tapped.
 */
export function snapPointToNearestStreet(
  x: number,
  y: number,
  houseSize: number,
  objects: MapObject[],
  maxDist = 68
): { x: number; y: number; snapped: boolean } {
  const existingHouses = objects.filter(
    (o): o is HouseObject => o.type === 'house' && o.visible
  );
  const isClear = (cx: number, cy: number) => {
    for (const h of existingHouses) {
      const minGap = Math.max(12, Math.round(((houseSize + h.size) / 2) * 0.78));
      if (Math.hypot(cx - h.x, cy - h.y) < minGap) {
        return false;
      }
    }
    return true;
  };

  interface StreetCandidate {
    dist: number;
    x: number;
    y: number;
    tx: number;
    ty: number;
  }

  const candidates: StreetCandidate[] = [];

  for (const obj of objects) {
    if (obj.type !== 'line' || !obj.visible) continue;
    const line = obj as LineObject;
    if (line.lineKind !== 'road' && line.lineKind !== 'street') continue;
    if (line.points.length < 4) continue;

    const rad = (line.rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    const toWorld = (lx: number, ly: number) => {
      const sx = lx * line.scaleX;
      const sy = ly * line.scaleY;
      return {
        x: line.x + sx * cos - sy * sin,
        y: line.y + sx * sin + sy * cos,
      };
    };

    const effectiveStroke =
      line.strokeWidth * Math.max(Math.abs(line.scaleX), Math.abs(line.scaleY));

    for (let i = 0; i < line.points.length - 2; i += 2) {
      const a = toWorld(line.points[i], line.points[i + 1]);
      const b = toWorld(line.points[i + 2], line.points[i + 3]);
      const abx = b.x - a.x;
      const aby = b.y - a.y;
      const lenSq = abx * abx + aby * aby;
      if (lenSq < 1) continue;

      const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (y - a.y) * aby) / lenSq));
      const qx = a.x + t * abx;
      const qy = a.y + t * aby;
      const dx = x - qx;
      const dy = y - qy;
      const dist = Math.hypot(dx, dy);

      if (dist < maxDist) {
        const len = Math.sqrt(lenSq);
        const tx = abx / len;
        const ty = aby / len;
        // Unit perpendicular normal
        let nx = -ty;
        let ny = tx;
        // Flip normal to match the side the user tapped
        const dot = dx * nx + dy * ny;
        if (dot < 0) {
          nx = -nx;
          ny = -ny;
        }
        const offset = effectiveStroke / 2 + houseSize / 2 + 5;
        candidates.push({
          dist,
          x: Math.round(qx + nx * offset),
          y: Math.round(qy + ny * offset),
          tx,
          ty,
        });
      }
    }
  }

  if (candidates.length === 0) {
    return { x, y, snapped: false };
  }

  candidates.sort((a, b) => a.dist - b.dist);

  // 1) Prefer closest street-snapped position that does not overlap any existing house
  for (const cand of candidates) {
    if (isClear(cand.x, cand.y)) {
      return { x: cand.x, y: cand.y, snapped: true };
    }
  }

  // 2) All direct snaps overlap (e.g. street crossing or tapping near existing house):
  //    nudge cleanly along the closest street tangent to the nearest open slot
  const primary = candidates[0];
  const step = Math.max(14, Math.round(houseSize * 0.92));
  for (let k = 1; k <= 3; k += 1) {
    for (const dir of [1, -1]) {
      const nx = Math.round(primary.x + primary.tx * step * k * dir);
      const ny = Math.round(primary.y + primary.ty * step * k * dir);
      if (isClear(nx, ny)) {
        return { x: nx, y: ny, snapped: true };
      }
    }
  }

  return { x: primary.x, y: primary.y, snapped: true };
}

function rectsOverlap(a: RectBox, b: RectBox, pad = 2): boolean {
  return !(
    a.maxX + pad < b.minX ||
    a.minX - pad > b.maxX ||
    a.maxY + pad < b.minY ||
    a.minY - pad > b.maxY
  );
}

function collectObstacleBoxes(objects: MapObject[]): RectBox[] {
  const boxes: RectBox[] = [];

  for (const obj of objects) {
    if (!obj.visible) continue;

    if (obj.type === 'house' || obj.type === 'symbol') {
      const half = (obj.size * Math.max(Math.abs(obj.scaleX), Math.abs(obj.scaleY))) / 2;
      boxes.push({
        minX: obj.x - half,
        minY: obj.y - half,
        maxX: obj.x + half,
        maxY: obj.y + half + (obj.type === 'symbol' && obj.label?.trim() ? 16 : 0),
      });
      continue;
    }

    if (obj.type === 'text') {
      const w = Math.max(36, obj.width * Math.abs(obj.scaleX));
      const h = Math.max(18, obj.fontSize * 1.45 * Math.abs(obj.scaleY));
      boxes.push({
        minX: obj.x,
        minY: obj.y,
        maxX: obj.x + w,
        maxY: obj.y + h,
      });
      continue;
    }

    if (obj.type === 'shape') {
      // Skip large background zone polygons/rects so labels can sit cleanly inside them
      const w = Math.abs(obj.width * obj.scaleX);
      const h = Math.abs(obj.height * obj.scaleY);
      if (obj.shapeKind === 'polygon' && obj.points && obj.points.length >= 6) {
        continue;
      }
      if (w * h > 30000) continue;
      boxes.push({ minX: obj.x, minY: obj.y, maxX: obj.x + w, maxY: obj.y + h });
      continue;
    }

    if (obj.type === 'line' && obj.points.length >= 4) {
      // Sample road/street/line segments into compact obstacle boxes
      const halfStroke = Math.max(4, obj.strokeWidth / 2);
      for (let i = 0; i < obj.points.length - 2; i += 2) {
        const ax = obj.x + obj.points[i] * obj.scaleX;
        const ay = obj.y + obj.points[i + 1] * obj.scaleY;
        const bx = obj.x + obj.points[i + 2] * obj.scaleX;
        const by = obj.y + obj.points[i + 3] * obj.scaleY;
        const segLen = Math.hypot(bx - ax, by - ay);
        const steps = Math.max(1, Math.min(20, Math.ceil(segLen / 28)));
        for (let s = 0; s <= steps; s += 1) {
          const t = s / steps;
          const px = ax + (bx - ax) * t;
          const py = ay + (by - ay) * t;
          boxes.push({
            minX: px - halfStroke,
            minY: py - halfStroke,
            maxX: px + halfStroke,
            maxY: py + halfStroke,
          });
        }
      }
    }
  }

  return boxes;
}

/**
 * Finds the nearest overlap-free position inside `drawArea` for a newly placed text label.
 */
export function findNonOverlappingTextPosition(
  desiredX: number,
  desiredY: number,
  estW: number,
  estH: number,
  objects: MapObject[],
  drawArea: { x: number; y: number; width: number; height: number }
): { x: number; y: number; moved: boolean } {
  const minX = drawArea.x + 6;
  const maxX = Math.max(minX, drawArea.x + drawArea.width - estW - 6);
  const minY = drawArea.y + 6;
  const maxY = Math.max(minY, drawArea.y + drawArea.height - estH - 6);

  const clampX = (v: number) => Math.max(minX, Math.min(maxX, v));
  const clampY = (v: number) => Math.max(minY, Math.min(maxY, v));

  const startX = clampX(desiredX);
  const startY = clampY(desiredY);

  const obstacles = collectObstacleBoxes(objects);
  const isClear = (cx: number, cy: number) => {
    const candidate: RectBox = { minX: cx, minY: cy, maxX: cx + estW, maxY: cy + estH };
    for (const box of obstacles) {
      if (rectsOverlap(candidate, box, 3)) return false;
    }
    return true;
  };

  if (isClear(startX, startY)) {
    return { x: Math.round(startX), y: Math.round(startY), moved: false };
  }

  const ringStep = 18;
  const maxRings = 14;
  for (let ring = 1; ring <= maxRings; ring += 1) {
    const r = ring * ringStep;
    const angles = 12;
    for (let k = 0; k < angles; k += 1) {
      const theta = (k / angles) * Math.PI * 2;
      const cx = clampX(startX + Math.cos(theta) * r);
      const cy = clampY(startY + Math.sin(theta) * r);
      if (isClear(cx, cy)) {
        return { x: Math.round(cx), y: Math.round(cy), moved: true };
      }
    }
  }

  return { x: Math.round(startX), y: Math.round(startY), moved: false };
}

/**
 * Returns true if a symbol's label should flip ABOVE the symbol to avoid
 * overlapping a house or another symbol directly underneath it.
 */
export function shouldFlipSymbolLabelAbove(
  sym: SymbolObject,
  objects: MapObject[]
): boolean {
  if (!sym.label || !sym.label.trim()) return false;
  if (sym.symbolKind === 'transit_point' || sym.symbolKind === 'aic_point') return false;

  const half = (sym.size * Math.max(Math.abs(sym.scaleX), Math.abs(sym.scaleY))) / 2;
  const labelH = (sym.labelFontSize || 11) + 8;
  const belowBox: RectBox = {
    minX: sym.x - 48,
    maxX: sym.x + 48,
    minY: sym.y + half + 1,
    maxY: sym.y + half + 2 + labelH,
  };
  const aboveBox: RectBox = {
    minX: sym.x - 48,
    maxX: sym.x + 48,
    minY: sym.y - half - labelH - 2,
    maxY: sym.y - half - 1,
  };

  let blockedBelow = false;
  let blockedAbove = false;

  for (const obj of objects) {
    if (obj.id === sym.id || !obj.visible) continue;
    if (obj.type !== 'house' && obj.type !== 'symbol') continue;
    const oh = (obj.size * Math.max(Math.abs(obj.scaleX), Math.abs(obj.scaleY))) / 2;
    const box: RectBox = {
      minX: obj.x - oh,
      maxX: obj.x + oh,
      minY: obj.y - oh,
      maxY: obj.y + oh,
    };
    if (rectsOverlap(belowBox, box, 1)) blockedBelow = true;
    if (rectsOverlap(aboveBox, box, 1)) blockedAbove = true;
    if (blockedBelow && blockedAbove) break;
  }

  return blockedBelow && !blockedAbove;
}

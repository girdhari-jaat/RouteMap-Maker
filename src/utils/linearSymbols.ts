import { LineKind } from '../types/map';

export type LinearSymbolLineKind = 'road' | 'street' | 'watercourse' | 'canal' | 'railway';

export function isLinearSymbolLineKind(kind: LineKind | string): kind is LinearSymbolLineKind {
  return (
    kind === 'road' ||
    kind === 'street' ||
    kind === 'watercourse' ||
    kind === 'canal' ||
    kind === 'railway'
  );
}

interface Pt {
  x: number;
  y: number;
}

function toPoints(flat: number[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) {
    const p = { x: flat[i], y: flat[i + 1] };
    const prev = out[out.length - 1];
    if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > 0.5) {
      out.push(p);
    }
  }
  return out;
}

/**
 * Computes miter-clamped parallel left/right offset polylines for a flat [x0,y0,x1,y1,...] path.
 * Used for railway double rails and watercourse inner dotted banks.
 */
export function computeOffsetPolylines(
  flatPoints: number[],
  halfOffset: number
): { left: number[]; right: number[] } {
  const pts = toPoints(flatPoints);
  if (pts.length < 2) {
    return { left: [], right: [] };
  }

  const left: number[] = [];
  const right: number[] = [];
  const maxMiter = halfOffset * 2.2;

  for (let i = 0; i < pts.length; i += 1) {
    const curr = pts[i];
    const prev = i > 0 ? pts[i - 1] : null;
    const next = i < pts.length - 1 ? pts[i + 1] : null;

    let nx = 0;
    let ny = 0;
    let scale = halfOffset;

    if (prev && next) {
      const d1x = curr.x - prev.x;
      const d1y = curr.y - prev.y;
      const l1 = Math.hypot(d1x, d1y) || 1;
      const n1x = -d1y / l1;
      const n1y = d1x / l1;

      const d2x = next.x - curr.x;
      const d2y = next.y - curr.y;
      const l2 = Math.hypot(d2x, d2y) || 1;
      const n2x = -d2y / l2;
      const n2y = d2x / l2;

      const bx = n1x + n2x;
      const by = n1y + n2y;
      const bl = Math.hypot(bx, by);
      if (bl < 0.001) {
        nx = n1x;
        ny = n1y;
      } else {
        nx = bx / bl;
        ny = by / bl;
        const denom = nx * n1x + ny * n1y;
        scale = denom > 0.25 ? Math.min(maxMiter, halfOffset / denom) : maxMiter;
      }
    } else if (next) {
      const dx = next.x - curr.x;
      const dy = next.y - curr.y;
      const l = Math.hypot(dx, dy) || 1;
      nx = -dy / l;
      ny = dx / l;
    } else if (prev) {
      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const l = Math.hypot(dx, dy) || 1;
      nx = -dy / l;
      ny = dx / l;
    }

    left.push(curr.x + nx * scale, curr.y + ny * scale);
    right.push(curr.x - nx * scale, curr.y - ny * scale);
  }

  return { left, right };
}

/**
 * Generates evenly spaced perpendicular railway sleeper tie segments [x1, y1, x2, y2]
 * marching along the cumulative arc length of the polyline.
 */
export function computeRailwayTies(
  flatPoints: number[],
  spacing: number,
  halfLen: number
): Array<[number, number, number, number]> {
  const pts = toPoints(flatPoints);
  if (pts.length < 2 || spacing <= 0) return [];

  const ties: Array<[number, number, number, number]> = [];
  let nextDist = spacing * 0.5;
  let accum = 0;

  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const segLen = Math.hypot(dx, dy);
    if (segLen < 0.5) continue;

    const nx = -dy / segLen;
    const ny = dx / segLen;

    while (nextDist <= accum + segLen) {
      const t = (nextDist - accum) / segLen;
      const cx = a.x + dx * t;
      const cy = a.y + dy * t;
      ties.push([
        cx + nx * halfLen,
        cy + ny * halfLen,
        cx - nx * halfLen,
        cy - ny * halfLen,
      ]);
      nextDist += spacing;
    }

    accum += segLen;
  }

  return ties;
}

/**
 * Computes a crisp small '>' chevron polyline [topX, topY, tipX, tipY, botX, botY]
 * anchored at the start of a line and pointing along the forward travel direction,
 * visually distinguishing the start marker ('>') from the filled end arrowhead ('▶').
 */
export function computeStartChevronPoints(
  flatPoints: number[],
  strokeWidth: number
): number[] | null {
  if (flatPoints.length < 4) return null;
  const x0 = flatPoints[0];
  const y0 = flatPoints[1];

  let refX = flatPoints[2];
  let refY = flatPoints[3];
  for (let i = 2; i < flatPoints.length - 1; i += 2) {
    const px = flatPoints[i];
    const py = flatPoints[i + 1];
    if (Math.hypot(px - x0, py - y0) >= 5) {
      refX = px;
      refY = py;
      break;
    }
    refX = px;
    refY = py;
  }

  const dx = refX - x0;
  const dy = refY - y0;
  const len = Math.hypot(dx, dy);
  if (len < 1) return null;

  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const armBack = Math.max(5.5, strokeWidth * 2.1);
  const wingHalf = Math.max(3.8, strokeWidth * 1.45);
  const tipOffset = Math.max(1.2, strokeWidth * 0.45);

  const tipX = x0 + ux * tipOffset;
  const tipY = y0 + uy * tipOffset;
  const topX = tipX - ux * armBack + nx * wingHalf;
  const topY = tipY - uy * armBack + ny * wingHalf;
  const botX = tipX - ux * armBack - nx * wingHalf;
  const botY = tipY - uy * armBack - ny * wingHalf;

  return [topX, topY, tipX, tipY, botX, botY];
}

function polylineLength(flat: number[]): number {
  let len = 0;
  for (let i = 0; i + 3 < flat.length; i += 2) {
    len += Math.hypot(flat[i + 2] - flat[i], flat[i + 3] - flat[i + 1]);
  }
  return len;
}

function trimPolylineStart(flat: number[], trimDist: number): number[] {
  if (flat.length < 4 || trimDist <= 0) return flat;
  let remaining = trimDist;
  for (let i = 0; i + 3 < flat.length; i += 2) {
    const ax = flat[i];
    const ay = flat[i + 1];
    const bx = flat[i + 2];
    const by = flat[i + 3];
    const segLen = Math.hypot(bx - ax, by - ay);
    if (remaining < segLen || i + 4 >= flat.length) {
      const t = segLen > 0.001 ? Math.min(0.65, remaining / segLen) : 0;
      const nx = ax + (bx - ax) * t;
      const ny = ay + (by - ay) * t;
      return [nx, ny, ...flat.slice(i + 2)];
    }
    remaining -= segLen;
  }
  return flat;
}

function trimPolylineEnd(flat: number[], trimDist: number): number[] {
  if (flat.length < 4 || trimDist <= 0) return flat;
  let remaining = trimDist;
  for (let i = flat.length - 4; i >= 0; i -= 2) {
    const ax = flat[i];
    const ay = flat[i + 1];
    const bx = flat[i + 2];
    const by = flat[i + 3];
    const segLen = Math.hypot(bx - ax, by - ay);
    if (remaining < segLen || i === 0) {
      const t = segLen > 0.001 ? Math.min(0.65, remaining / segLen) : 0;
      const nx = bx - (bx - ax) * t;
      const ny = by - (by - ay) * t;
      return [...flat.slice(0, i + 2), nx, ny];
    }
    remaining -= segLen;
  }
  return flat;
}

function reverseFlatPolyline(flat: number[]): number[] {
  const out: number[] = [];
  for (let i = flat.length - 2; i >= 0; i -= 2) {
    out.push(flat[i], flat[i + 1]);
  }
  return out;
}

/**
 * Generates two parallel offset opposite-direction arrow tracks (forward top lane
 * & reversed bottom return lane) matching the 2-way Double Arrow specification.
 */
export function computeDoubleArrowTracks(
  flatPoints: number[],
  strokeWidth: number
): { forward: number[]; backward: number[]; hitWidth: number } {
  const halfOffset = Math.max(4.5, strokeWidth * 1.9);
  const hitWidth = Math.max(18, halfOffset * 2 + strokeWidth + 8);
  const { left, right } = computeOffsetPolylines(flatPoints, halfOffset);
  if (left.length < 4 || right.length < 4) {
    return {
      forward: flatPoints,
      backward: reverseFlatPolyline(flatPoints),
      hitWidth,
    };
  }
  const len = polylineLength(flatPoints);
  const trim = len > 24 ? Math.min(len * 0.16, Math.max(7, strokeWidth * 4)) : 0;
  const forward = trim > 0 ? trimPolylineStart(right, trim) : right;
  const backwardRaw = trim > 0 ? trimPolylineEnd(left, trim) : left;
  return {
    forward,
    backward: reverseFlatPolyline(backwardRaw),
    hitWidth,
  };
}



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

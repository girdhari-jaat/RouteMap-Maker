import { LINE_PRESETS } from '../constants/template';
import { HouseObject, LineObject, MapObject, MapPage } from '../types/map';
import { generateId } from './id';

export const SMART_FOOTPRINT_ANGLE_DEG = 20;
export const SMART_FOOTPRINT_DISTANCE_FACTOR = 1.2;

export function footprintPairKey(fromHouseId: string, toHouseId: string): string {
  return `${fromHouseId}->${toHouseId}`;
}

export function isSmartFootprintEnabled(page: MapPage): boolean {
  return page.houseSettings.smartFootprint !== false;
}

export function isSmartFootprintLine(obj: MapObject): obj is LineObject {
  return obj.type === 'line' && obj.lineKind === 'footprint' && Boolean(obj.smartFootprint);
}

interface ArrowGeom {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

/**
 * Computes a clean standalone arrow segment from the edge of `prev` house
 * toward the edge of `curr` house (lower house # -> higher house #).
 * Returns null if the two houses overlap too tightly to draw a legible arrow.
 */
function computeArrowGeometry(prev: HouseObject, curr: HouseObject): ArrowGeom | null {
  const vx = curr.x - prev.x;
  const vy = curr.y - prev.y;
  const dist = Math.hypot(vx, vy);
  const edgeGap = dist - (prev.size + curr.size) / 2;

  if (dist < 4 || edgeGap < 10) {
    return null;
  }

  const ux = vx / dist;
  const uy = vy / dist;
  const pad = Math.min(6, Math.max(2, (edgeGap - 10) / 2));

  const startOffset = prev.size / 2 + pad;
  const endOffset = curr.size / 2 + pad;

  const sx = Math.round(prev.x + ux * startOffset);
  const sy = Math.round(prev.y + uy * startOffset);
  const ex = Math.round(curr.x - ux * endOffset);
  const ey = Math.round(curr.y - uy * endOffset);

  const adx = ex - sx;
  const ady = ey - sy;
  if (Math.hypot(adx, ady) < 6) {
    return null;
  }

  return { x: sx, y: sy, dx: adx, dy: ady };
}

/**
 * Reconciles automatic smart footprint dashed arrows on the FootPrint layer.
 * - Never draws between every house.
 * - Draws a blue dashed arrow from lower # to higher # ONLY when:
 *   1. Route direction turns more than 20° (street turn), OR
 *   2. Gap between houses exceeds 1.2x house width.
 * - Preserves manual user adjustments unless one of that arrow's houses moved.
 * - Respects manually deleted footprints via `suppressedFootprints`.
 * - Never touches manually drawn (non-smart) footprint lines.
 */
export function reconcileSmartFootprints(
  page: MapPage,
  movedHouseIds?: Set<string>
): { objects: MapObject[]; suppressedFootprints: string[] } {
  const houses = page.objects
    .filter((o): o is HouseObject => o.type === 'house')
    .sort((a, b) => a.houseNumber - b.houseNumber);

  const houseIds = new Set(houses.map((h) => h.id));

  // Prune suppressed entries that reference deleted houses
  const prunedSuppressed = (page.suppressedFootprints || []).filter((key) => {
    const [fromId, toId] = key.split('->');
    return Boolean(fromId && toId && houseIds.has(fromId) && houseIds.has(toId));
  });
  const suppressedSet = new Set(prunedSuppressed);

  if (!isSmartFootprintEnabled(page)) {
    return {
      objects: page.objects,
      suppressedFootprints: prunedSuppressed,
    };
  }

  // Index existing auto smart footprint lines by pair key
  const existingByKey = new Map<string, LineObject>();
  for (const obj of page.objects) {
    if (isSmartFootprintLine(obj) && obj.fromHouseId && obj.toHouseId) {
      const key = footprintPairKey(obj.fromHouseId, obj.toHouseId);
      existingByKey.set(key, obj);
    }
  }

  const desiredByKey = new Map<string, LineObject>();
  const preset = LINE_PRESETS.footprint;

  for (let i = 1; i < houses.length; i += 1) {
    const prev = houses[i - 1];
    const curr = houses[i];
    if (curr.houseNumber <= prev.houseNumber) continue;

    const vx = curr.x - prev.x;
    const vy = curr.y - prev.y;
    const dist = Math.hypot(vx, vy);
    const houseWidth = Math.max(prev.size, curr.size);
    const gap = Math.max(0, dist - (prev.size + curr.size) / 2);

    let turnTrigger = false;
    if (i >= 2) {
      const prevPrev = houses[i - 2];
      const pvx = prev.x - prevPrev.x;
      const pvy = prev.y - prevPrev.y;
      const pLen = Math.hypot(pvx, pvy);
      if (pLen > 4 && dist > 4) {
        const dot = Math.max(-1, Math.min(1, (pvx * vx + pvy * vy) / (pLen * dist)));
        const angleDeg = Math.acos(dot) * (180 / Math.PI);
        turnTrigger = angleDeg > SMART_FOOTPRINT_ANGLE_DEG;
      }
    }

    const distanceTrigger = gap > SMART_FOOTPRINT_DISTANCE_FACTOR * houseWidth;
    if (!turnTrigger && !distanceTrigger) continue;

    const key = footprintPairKey(prev.id, curr.id);
    if (suppressedSet.has(key)) continue;

    const geom = computeArrowGeometry(prev, curr);
    if (!geom) continue;

    const existing = existingByKey.get(key);
    if (existing) {
      const endpointMoved =
        Boolean(movedHouseIds) &&
        (movedHouseIds!.has(prev.id) || movedHouseIds!.has(curr.id));

      if (existing.userAdjusted && !endpointMoved) {
        // Keep the user's manual adjustment intact
        desiredByKey.set(key, existing);
      } else {
        desiredByKey.set(key, {
          ...existing,
          x: geom.x,
          y: geom.y,
          rotation: 0,
          scaleX: 1,
          scaleY: 1,
          points: [0, 0, geom.dx, geom.dy],
          arrowStart: false,
          arrowEnd: true,
          userAdjusted: false,
        });
      }
    } else {
      const line: LineObject = {
        id: generateId('line'),
        type: 'line',
        lineKind: 'footprint',
        x: geom.x,
        y: geom.y,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity: 1,
        visible: true,
        locked: false,
        points: [0, 0, geom.dx, geom.dy],
        stroke: preset.stroke,
        strokeWidth: preset.strokeWidth,
        lineStyle: preset.lineStyle,
        tension: 0,
        arrowStart: false,
        arrowEnd: true,
        closed: false,
        smartFootprint: true,
        fromHouseId: prev.id,
        toHouseId: curr.id,
        userAdjusted: false,
      };
      desiredByKey.set(key, line);
    }
  }

  // Rebuild objects array: preserve order for existing non-smart and kept smart footprints,
  // drop obsolete smart footprints, and append newly generated ones.
  const nextObjects: MapObject[] = [];
  const emittedKeys = new Set<string>();

  for (const obj of page.objects) {
    if (isSmartFootprintLine(obj) && obj.fromHouseId && obj.toHouseId) {
      const key = footprintPairKey(obj.fromHouseId, obj.toHouseId);
      const updated = desiredByKey.get(key);
      if (updated && !emittedKeys.has(key)) {
        nextObjects.push(updated);
        emittedKeys.add(key);
      }
    } else {
      nextObjects.push(obj);
    }
  }

  for (const [key, line] of desiredByKey.entries()) {
    if (!emittedKeys.has(key)) {
      nextObjects.push(line);
    }
  }

  return {
    objects: nextObjects,
    suppressedFootprints: prunedSuppressed,
  };
}

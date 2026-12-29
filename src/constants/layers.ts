import { LayerGroupId, LayerGroupState, MapObject, MapPage } from '../types/map';

export interface LayerGroupMeta {
  id: LayerGroupId;
  label: string;
}

// Default rendering order from bottom to top:
// Shapes (hills/areas) -> Roads & Lines -> FootPrint -> Symbols -> Houses -> Text
export const DEFAULT_LAYER_ORDER: LayerGroupId[] = [
  'shapes',
  'roads_lines',
  'footprint',
  'symbols',
  'houses',
  'text',
];

export const LAYER_GROUP_META: Record<LayerGroupId, LayerGroupMeta> = {
  roads_lines: { id: 'roads_lines', label: 'Roads & Lines' },
  text: { id: 'text', label: 'Text' },
  houses: { id: 'houses', label: 'Houses' },
  footprint: { id: 'footprint', label: 'FootPrint' },
  symbols: { id: 'symbols', label: 'Symbols' },
  shapes: { id: 'shapes', label: 'Shapes' },
};

export function getObjectLayerGroup(obj: MapObject): LayerGroupId {
  if (obj.type === 'text') return 'text';
  if (obj.type === 'house') return 'houses';
  if (obj.type === 'symbol') return 'symbols';
  if (obj.type === 'shape') return 'shapes';
  if (obj.type === 'line' && obj.lineKind === 'footprint') return 'footprint';
  return 'roads_lines';
}

export function getPageLayerOrder(page: MapPage): LayerGroupId[] {
  if (!page.layerOrder || page.layerOrder.length === 0) {
    return [...DEFAULT_LAYER_ORDER];
  }
  const seen = new Set<LayerGroupId>();
  const result: LayerGroupId[] = [];
  for (const id of page.layerOrder) {
    if (id in LAYER_GROUP_META && !seen.has(id)) {
      result.push(id);
      seen.add(id);
    }
  }
  for (const id of DEFAULT_LAYER_ORDER) {
    if (!seen.has(id)) result.push(id);
  }
  // Always keep 'shapes' (Area/background fills) at the very bottom beneath every other layer
  return ['shapes', ...result.filter((id) => id !== 'shapes')];
}

export function getLayerGroupState(
  page: MapPage,
  groupId: LayerGroupId
): LayerGroupState {
  return page.layerState?.[groupId] || { visible: true, locked: false };
}

/**
 * Returns objects ordered according to the page's grouped layer stacking order
 * while preserving relative insertion order within each group.
 */
export function getOrderedObjectsForPage(page: MapPage): MapObject[] {
  const order = getPageLayerOrder(page);
  const buckets: Record<LayerGroupId, MapObject[]> = {
    shapes: [],
    roads_lines: [],
    footprint: [],
    symbols: [],
    houses: [],
    text: [],
  };
  for (const obj of page.objects) {
    buckets[getObjectLayerGroup(obj)].push(obj);
  }
  // Ensure Area (polygon) shapes always render behind all other shapes too
  buckets.shapes.sort((a, b) => {
    const aPoly = a.type === 'shape' && a.shapeKind === 'polygon' ? 0 : 1;
    const bPoly = b.type === 'shape' && b.shapeKind === 'polygon' ? 0 : 1;
    return aPoly - bPoly;
  });
  const result: MapObject[] = [];
  for (const groupId of order) {
    result.push(...buckets[groupId]);
  }
  return result;
}

import React, { useRef } from 'react';
import Konva from 'konva';
import {
  Arrow,
  Circle,
  Ellipse,
  Group,
  Line,
  Rect,
  Text,
} from 'react-konva';
import { getDashArray } from '../../constants/template';
import {
  HouseObject,
  LineObject,
  MapObject,
  ShapeObject,
  SymbolObject,
  TextObject,
} from '../../types/map';
import {
  computeDoubleArrowTracks,
  computeStartChevronPoints,
  isLinearSymbolLineKind,
} from '../../utils/linearSymbols';
import { getHouseStatusColors, KonvaSymbolGraphic } from './KonvaSymbolNode';
import { LinearSymbolStroke } from './LinearSymbolStroke';
import { measureTextBackgroundBox } from '../../utils/text';

interface MapObjectNodeProps {
  obj: MapObject;
  isSelected: boolean;
  isSingleSelected: boolean;
  isSelectMode: boolean;
  isEditingText: boolean;
  onSelect: (id: string, additive: boolean) => void;
  onDoubleInteract: (obj: MapObject) => void;
  onDragStart: (obj: MapObject, e: Konva.KonvaEventObject<DragEvent>) => void;
  onDragMove: (obj: MapObject, e: Konva.KonvaEventObject<DragEvent>) => void;
  onDragEnd: (obj: MapObject, e: Konva.KonvaEventObject<DragEvent>) => void;
  onTransformEnd: (obj: MapObject, node: Konva.Node) => void;
  onContextMenu: (obj: MapObject, clientX: number, clientY: number) => void;
  onVertexDrag: (id: string, vertexIndex: number, x: number, y: number, commit: boolean) => void;
  onVertexInsert?: (id: string, afterIndex: number, x: number, y: number) => void;
  onVertexDelete?: (id: string, vertexIndex: number) => void;
  onDeleteFootprint?: (obj: LineObject) => void;
  flipLabelAbove?: boolean;
  settlementCountLabel?: string;
}

export const MapObjectNode: React.FC<MapObjectNodeProps> = React.memo(
  ({
    obj,
    isSelected,
    isSingleSelected,
    isSelectMode,
    isEditingText,
    onSelect,
    onDoubleInteract,
    onDragStart,
    onDragMove,
    onDragEnd,
    onTransformEnd,
    onContextMenu,
    onVertexDrag,
    onVertexInsert,
    onVertexDelete,
    onDeleteFootprint,
    flipLabelAbove = false,
    settlementCountLabel,
  }) => {
    const longPressTimer = useRef<number | null>(null);
    const touchStartPos = useRef<{ x: number; y: number } | null>(null);
    const longPressTriggered = useRef<boolean>(false);

    if (!obj.visible) return null;

    const isFootprint = obj.type === 'line' && obj.lineKind === 'footprint';

    const clearLongPress = () => {
      if (longPressTimer.current !== null) {
        window.clearTimeout(longPressTimer.current);
        longPressTimer.current = null;
      }
      touchStartPos.current = null;
    };

    const startLongPress = (clientX: number, clientY: number, delayMs: number) => {
      touchStartPos.current = { x: clientX, y: clientY };
      longPressTriggered.current = false;
      clearLongPress();
      longPressTimer.current = window.setTimeout(() => {
        longPressTimer.current = null;
        longPressTriggered.current = true;
        if (isFootprint && !obj.locked && onDeleteFootprint) {
          onDeleteFootprint(obj as LineObject);
        } else {
          onContextMenu(obj, clientX, clientY);
        }
      }, delayMs);
    };

    const handlePointerDown = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      const evt = e.evt;
      if ('button' in evt && evt.button === 2) {
        return;
      }
      if ('touches' in evt && evt.touches.length === 1) {
        const t = evt.touches[0];
        startLongPress(t.clientX, t.clientY, 520);
      } else if (isFootprint && !obj.locked && 'button' in evt && evt.button === 0) {
        startLongPress(evt.clientX, evt.clientY, 560);
      }
    };

    const handlePointerMove = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      if (!touchStartPos.current) return;
      const evt = e.evt;
      let cx: number | null = null;
      let cy: number | null = null;
      if ('touches' in evt) {
        if (evt.touches.length === 1) {
          cx = evt.touches[0].clientX;
          cy = evt.touches[0].clientY;
        } else {
          clearLongPress();
          return;
        }
      } else {
        cx = evt.clientX;
        cy = evt.clientY;
      }
      const dx = Math.abs(cx - touchStartPos.current.x);
      const dy = Math.abs(cy - touchStartPos.current.y);
      if (dx > 7 || dy > 7) {
        clearLongPress();
      }
    };

    const handleClick = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      const wasLongPress = longPressTriggered.current;
      longPressTriggered.current = false;
      clearLongPress();
      if (wasLongPress) {
        e.cancelBubble = true;
        return;
      }
      e.cancelBubble = true;
      const additive = 'shiftKey' in e.evt ? e.evt.shiftKey : false;
      onSelect(obj.id, additive);
    };

    const handleDbl = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      clearLongPress();
      e.cancelBubble = true;
      onDoubleInteract(obj);
    };

    const handleContext = (e: Konva.KonvaEventObject<PointerEvent>) => {
      e.evt.preventDefault();
      e.cancelBubble = true;
      clearLongPress();
      onContextMenu(obj, e.evt.clientX, e.evt.clientY);
    };

    const draggable = isSelectMode && !obj.locked;

    const commonProps = {
      id: obj.id,
      name: `map-obj ${obj.id}`,
      x: obj.x,
      y: obj.y,
      rotation: obj.rotation,
      scaleX: obj.scaleX,
      scaleY: obj.scaleY,
      opacity: obj.opacity,
      draggable,
      onClick: handleClick,
      onTap: handleClick,
      onDblClick: handleDbl,
      onDblTap: handleDbl,
      onTouchStart: handlePointerDown,
      onTouchMove: handlePointerMove,
      onTouchEnd: clearLongPress,
      onMouseDown: handlePointerDown,
      onMouseMove: handlePointerMove,
      onMouseUp: clearLongPress,
      onMouseLeave: clearLongPress,
      onContextMenu: handleContext,
      onDragStart: (e: Konva.KonvaEventObject<DragEvent>) => {
        clearLongPress();
        onDragStart(obj, e);
      },
      onDragMove: (e: Konva.KonvaEventObject<DragEvent>) => onDragMove(obj, e),
      onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => onDragEnd(obj, e),
      onTransformEnd: (e: Konva.KonvaEventObject<Event>) => onTransformEnd(obj, e.target),
    };

    if (obj.type === 'text') {
      const t = obj as TextObject;
      if (isEditingText) return null;
      const box = measureTextBackgroundBox(t);
      const hasVisibleText = t.text.trim().length > 0;

      return (
        <Group {...commonProps}>
          {t.showBackground && hasVisibleText && (
            <Rect
              x={box.x}
              y={box.y}
              width={box.width}
              height={box.height}
              fill={t.backgroundColor || '#ffffff'}
              stroke="rgba(15, 23, 42, 0.16)"
              strokeWidth={0.6}
              cornerRadius={3}
              opacity={0.96}
            />
          )}
          <Text
            text={t.text || ' '}
            fontSize={t.fontSize}
            fontFamily={box.resolvedFontFamily}
            fontStyle={t.fontStyle}
            fill={t.fill}
            align={box.resolvedAlign}
            width={box.textWidth}
            lineHeight={box.isUrdu ? 1.45 : 1.25}
            padding={2}
          />
          {isSelected && (
            <Rect
              x={hasVisibleText ? box.x : -2}
              y={box.y}
              width={hasVisibleText ? box.width : box.textWidth + 4}
              height={box.height}
              stroke="#1d4ed8"
              strokeWidth={1}
              dash={[4, 3]}
              listening={false}
            />
          )}
        </Group>
      );
    }

    if (obj.type === 'house') {
      const h = obj as HouseObject;
      const colors = getHouseStatusColors(h.status);
      const stroke = h.status === 'normal' ? h.strokeColor || colors.stroke : colors.stroke;
      const fill = h.status === 'normal' ? h.fillColor || colors.fill : colors.fill;
      const half = h.size / 2;

      let numX = -26;
      let numY = half + 1;
      let numW = 52;
      let numH: number | undefined;
      let numAlign: 'center' | 'left' = 'center';

      if (h.numberPosition === 'top') {
        numY = -half - h.numberFontSize - 3;
      } else if (h.numberPosition === 'inside') {
        // House body rect spans y=14..27.5 in 32x32 base box (center y=20.75 vs group origin y=16)
        const bodyCenterY = h.size * ((20.75 - 16) / 32);
        numH = h.numberFontSize + 4;
        numY = bodyCenterY - numH / 2;
      } else if (h.numberPosition === 'right') {
        numX = half + 3;
        numY = -h.numberFontSize / 2;
        numW = 42;
        numAlign = 'left';
      }

      return (
        <Group {...commonProps}>
          <Circle
            x={0}
            y={0}
            radius={Math.max(20, half + 6)}
            fill="rgba(0,0,0,0.01)"
          />
          {isSelected && (
            <Circle
              x={0}
              y={0}
              radius={half + 5}
              stroke="#1d4ed8"
              strokeWidth={1.5}
              dash={[3, 2]}
              listening={false}
            />
          )}
          <KonvaSymbolGraphic
            kind="house_hold"
            size={h.size}
            strokeColor={stroke}
            fillColor={fill}
          />
          {/* Status badge for special houses */}
          {colors.badgeColor && colors.badgeText && (() => {
            const isStartEnd = h.status === 'start' || h.status === 'end';
            const badgeRadius = isStartEnd ? 9.5 : 6.5;
            const badgeFont = isStartEnd ? 12 : 8;
            return (
              <Group x={half - 3} y={-half + 3} listening={false}>
                <Circle radius={badgeRadius} fill={colors.badgeColor} />
                <Text
                  x={-badgeRadius}
                  y={-badgeRadius}
                  width={badgeRadius * 2}
                  height={badgeRadius * 2}
                  text={colors.badgeText}
                  fontSize={badgeFont}
                  fontStyle="bold"
                  fontFamily="DM Sans, sans-serif"
                  fill="#ffffff"
                  align="center"
                  verticalAlign="middle"
                />
              </Group>
            );
          })()}
          {/* House Number */}
          <Text
            x={numX}
            y={numY}
            width={numW}
            height={numH}
            verticalAlign={h.numberPosition === 'inside' ? 'middle' : 'top'}
            text={String(h.houseNumber)}
            fontSize={h.numberFontSize}
            fontStyle="bold"
            fontFamily="IBM Plex Mono, DM Sans, sans-serif"
            fill={h.status === 'refusal' ? '#dc2626' : '#111827'}
            align={numAlign}
            listening={false}
          />
        </Group>
      );
    }

    if (obj.type === 'symbol') {
      const s = obj as SymbolObject;
      const half = s.size / 2;
      const baseLabel = (s.label || '').trim();
      const displayLabel =
        settlementCountLabel && s.symbolKind === 'settlement'
          ? baseLabel
            ? `${baseLabel} (${settlementCountLabel})`
            : `(${settlementCountLabel})`
          : baseLabel;
      const hasLabel = displayLabel.length > 0;
      const isUrdu =
        s.labelDirection === 'rtl' ||
        (hasLabel && /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(displayLabel));
      const labelFontSize = s.labelFontSize || 11;
      const labelY = flipLabelAbove ? -half - labelFontSize - 6 : half + 2;

      return (
        <Group {...commonProps}>
          <Circle
            x={0}
            y={0}
            radius={Math.max(20, half + 6)}
            fill="rgba(0,0,0,0.01)"
          />
          {isSelected && (
            <Rect
              x={-half - 4}
              y={-half - 4}
              width={s.size + 8}
              height={s.size + 8}
              stroke="#1d4ed8"
              strokeWidth={1.2}
              dash={[3, 2]}
              listening={false}
            />
          )}
          <KonvaSymbolGraphic
            kind={s.symbolKind}
            size={s.size}
            strokeColor={s.color}
            label={s.label}
          />
          {hasLabel && s.symbolKind !== 'transit_point' && s.symbolKind !== 'aic_point' && (
            <Text
              x={-68}
              y={labelY}
              width={136}
              text={displayLabel}
              fontSize={labelFontSize}
              fontStyle="bold"
              fontFamily={
                isUrdu
                  ? '"Noto Naskh Arabic", "Noto Sans Arabic", Tahoma, Arial, system-ui, sans-serif'
                  : '"DM Sans", system-ui, -apple-system, sans-serif'
              }
              fill="#111827"
              align="center"
            />
          )}
        </Group>
      );
    }

    if (obj.type === 'line') {
      const l = obj as LineObject;
      const dash = getDashArray(l.lineStyle, l.strokeWidth, l.lineKind);
      const hitWidth = Math.max(16, l.strokeWidth + 10);
      const isDoubleArrow = l.lineKind === 'double_arrow';
      const showEndArrow = l.arrowEnd;
      const startChevron =
        !isDoubleArrow && l.arrowStart
          ? computeStartChevronPoints(l.points, l.strokeWidth)
          : null;
      const doubleTracks = isDoubleArrow
        ? computeDoubleArrowTracks(l.points, l.strokeWidth)
        : null;

      const vertexHandles: React.ReactNode[] = [];
      if (isSingleSelected && isSelectMode && !l.locked && l.points.length >= 4) {
        const pointCount = Math.floor(l.points.length / 2);
        const segCount = l.closed ? pointCount : pointCount - 1;

        // Midpoint '+' handles to insert new vertices along any segment
        if (onVertexInsert) {
          for (let i = 0; i < segCount; i += 1) {
            const nextIdx = (i + 1) % pointCount;
            const x1 = l.points[i * 2];
            const y1 = l.points[i * 2 + 1];
            const x2 = l.points[nextIdx * 2];
            const y2 = l.points[nextIdx * 2 + 1];
            if (Math.hypot(x2 - x1, y2 - y1) < 22) continue;
            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;
            const insertPt = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
              e.cancelBubble = true;
              onVertexInsert(l.id, i, mx, my);
            };
            vertexHandles.push(
              <Group
                key={`mid-${i}`}
                x={mx}
                y={my}
                onClick={insertPt}
                onTap={insertPt}
                onMouseDown={(e) => {
                  e.cancelBubble = true;
                }}
                onTouchStart={(e) => {
                  e.cancelBubble = true;
                }}
              >
                <Circle radius={10} fill="rgba(0,0,0,0.01)" />
                <Circle
                  radius={5.5}
                  fill="#eff6ff"
                  stroke="#2563eb"
                  strokeWidth={1.3}
                  opacity={0.92}
                />
                <Line
                  points={[-2.6, 0, 2.6, 0]}
                  stroke="#1d4ed8"
                  strokeWidth={1.4}
                  lineCap="round"
                  listening={false}
                />
                <Line
                  points={[0, -2.6, 0, 2.6]}
                  stroke="#1d4ed8"
                  strokeWidth={1.4}
                  lineCap="round"
                  listening={false}
                />
              </Group>
            );
          }
        }

        // Draggable vertex handles (double-click / double-tap / right-click removes point when > 2)
        for (let i = 0; i < l.points.length; i += 2) {
          const vi = i / 2;
          const isEnd = vi === 0 || vi === pointCount - 1;
          const removePt = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent | PointerEvent>) => {
            if (!onVertexDelete || pointCount <= 2) return;
            e.evt.preventDefault?.();
            e.cancelBubble = true;
            onVertexDelete(l.id, vi);
          };
          vertexHandles.push(
            <Circle
              key={`v-${vi}`}
              x={l.points[i]}
              y={l.points[i + 1]}
              radius={isEnd ? 6.5 : 5.8}
              hitStrokeWidth={12}
              fill={isEnd ? '#ffffff' : '#dbeafe'}
              stroke="#1d4ed8"
              strokeWidth={2}
              draggable
              onMouseDown={(e) => {
                e.cancelBubble = true;
              }}
              onTouchStart={(e) => {
                e.cancelBubble = true;
              }}
              onClick={(e) => {
                e.cancelBubble = true;
              }}
              onTap={(e) => {
                e.cancelBubble = true;
              }}
              onDblClick={removePt}
              onDblTap={removePt}
              onContextMenu={removePt}
              onDragStart={(e) => {
                e.cancelBubble = true;
              }}
              onDragMove={(e) => {
                e.cancelBubble = true;
                onVertexDrag(l.id, vi, e.target.x(), e.target.y(), false);
              }}
              onDragEnd={(e) => {
                e.cancelBubble = true;
                onVertexDrag(l.id, vi, e.target.x(), e.target.y(), true);
              }}
            />
          );
        }
      }

      return (
        <Group {...commonProps}>
          {isLinearSymbolLineKind(l.lineKind) ? (
            <LinearSymbolStroke
              kind={l.lineKind}
              points={l.points}
              strokeWidth={l.strokeWidth}
              tension={l.tension}
              hitStrokeWidth={hitWidth}
            />
          ) : doubleTracks ? (
            <>
              <Line
                points={l.points}
                stroke="transparent"
                strokeWidth={doubleTracks.hitWidth}
                hitStrokeWidth={hitWidth}
                lineCap="round"
                lineJoin="round"
              />
              <Arrow
                points={doubleTracks.forward}
                stroke={l.stroke}
                fill={l.stroke}
                strokeWidth={l.strokeWidth}
                lineCap="round"
                lineJoin="round"
                dash={dash}
                tension={l.tension}
                pointerAtBeginning={false}
                pointerAtEnding
                pointerLength={Math.max(5, l.strokeWidth * 2.0)}
                pointerWidth={Math.max(4.6, l.strokeWidth * 1.75)}
                hitStrokeWidth={hitWidth}
              />
              <Arrow
                points={doubleTracks.backward}
                stroke={l.stroke}
                fill={l.stroke}
                strokeWidth={l.strokeWidth}
                lineCap="round"
                lineJoin="round"
                dash={dash}
                tension={l.tension}
                pointerAtBeginning={false}
                pointerAtEnding
                pointerLength={Math.max(5, l.strokeWidth * 2.0)}
                pointerWidth={Math.max(4.6, l.strokeWidth * 1.75)}
                hitStrokeWidth={hitWidth}
              />
            </>
          ) : showEndArrow ? (
            <Arrow
              points={l.points}
              stroke={l.stroke}
              fill={l.stroke}
              strokeWidth={l.strokeWidth}
              lineCap="round"
              lineJoin="round"
              dash={dash}
              tension={l.tension}
              pointerAtBeginning={false}
              pointerAtEnding
              pointerLength={Math.max(5.5, l.strokeWidth * 2.2)}
              pointerWidth={Math.max(5, l.strokeWidth * 1.85)}
              hitStrokeWidth={hitWidth}
            />
          ) : (
            <Line
              points={l.points}
              stroke={l.stroke}
              strokeWidth={l.strokeWidth}
              lineCap="round"
              lineJoin="round"
              dash={dash}
              tension={l.tension}
              closed={l.closed}
              hitStrokeWidth={hitWidth}
            />
          )}
          {!isLinearSymbolLineKind(l.lineKind) && startChevron && (
            <Line
              points={startChevron}
              stroke={l.stroke}
              strokeWidth={Math.max(1.8, l.strokeWidth * 0.9)}
              lineCap="round"
              lineJoin="round"
              listening={false}
            />
          )}
          {isSelected && (
            <Line
              points={l.points}
              stroke="#1d4ed8"
              strokeWidth={1.2}
              dash={[4, 4]}
              tension={l.tension}
              closed={l.closed}
              listening={false}
            />
          )}
          {vertexHandles}
        </Group>
      );
    }

    if (obj.type === 'shape') {
      const sh = obj as ShapeObject;
      if (sh.shapeKind === 'rectangle') {
        return (
          <Group {...commonProps}>
            <Rect
              width={sh.width}
              height={sh.height}
              fill={sh.fill}
              stroke={sh.stroke}
              strokeWidth={sh.strokeWidth}
              cornerRadius={2}
            />
            {isSelected && (
              <Rect
                x={-3}
                y={-3}
                width={sh.width + 6}
                height={sh.height + 6}
                stroke="#1d4ed8"
                strokeWidth={1.3}
                dash={[4, 3]}
                listening={false}
              />
            )}
          </Group>
        );
      }
      if (sh.shapeKind === 'circle') {
        const r = Math.max(8, Math.min(sh.width, sh.height) / 2);
        return (
          <Group {...commonProps}>
            <Circle
              x={r}
              y={r}
              radius={r}
              fill={sh.fill}
              stroke={sh.stroke}
              strokeWidth={sh.strokeWidth}
            />
            {isSelected && (
              <Circle
                x={r}
                y={r}
                radius={r + 3}
                stroke="#1d4ed8"
                strokeWidth={1.3}
                dash={[4, 3]}
                listening={false}
              />
            )}
          </Group>
        );
      }
      if (sh.shapeKind === 'ellipse') {
        return (
          <Group {...commonProps}>
            <Ellipse
              x={sh.width / 2}
              y={sh.height / 2}
              radiusX={Math.max(4, sh.width / 2)}
              radiusY={Math.max(4, sh.height / 2)}
              fill={sh.fill}
              stroke={sh.stroke}
              strokeWidth={sh.strokeWidth}
            />
            {isSelected && (
              <Ellipse
                x={sh.width / 2}
                y={sh.height / 2}
                radiusX={Math.max(4, sh.width / 2) + 3}
                radiusY={Math.max(4, sh.height / 2) + 3}
                stroke="#1d4ed8"
                strokeWidth={1.3}
                dash={[4, 3]}
                listening={false}
              />
            )}
          </Group>
        );
      }
      if ((sh.shapeKind === 'polygon' || sh.shapeKind === 'freehand') && sh.points) {
        const polygonHandles: React.ReactNode[] = [];
        if (sh.shapeKind === 'polygon' && isSingleSelected && isSelectMode && !sh.locked) {
          for (let i = 0; i < sh.points.length; i += 2) {
            const vi = i / 2;
            polygonHandles.push(
              <Circle
                key={vi}
                x={sh.points[i]}
                y={sh.points[i + 1]}
                radius={7}
                fill="#ffffff"
                stroke="#1d4ed8"
                strokeWidth={2}
                draggable
                onDragStart={(e) => {
                  e.cancelBubble = true;
                }}
                onDragMove={(e) => {
                  e.cancelBubble = true;
                  onVertexDrag(sh.id, vi, e.target.x(), e.target.y(), false);
                }}
                onDragEnd={(e) => {
                  e.cancelBubble = true;
                  onVertexDrag(sh.id, vi, e.target.x(), e.target.y(), true);
                }}
              />
            );
          }
        }
        return (
          <Group {...commonProps}>
            <Line
              points={sh.points}
              fill={sh.closed ? sh.fill : undefined}
              stroke={sh.stroke}
              strokeWidth={sh.strokeWidth}
              closed={sh.closed}
              lineCap="round"
              lineJoin="round"
              tension={sh.shapeKind === 'polygon' ? 0.3 : 0.25}
              hitStrokeWidth={12}
            />
            {isSelected && (
              <Line
                points={sh.points}
                stroke="#1d4ed8"
                strokeWidth={1.3}
                closed={sh.closed}
                dash={[4, 3]}
                lineCap="round"
                lineJoin="round"
                tension={sh.shapeKind === 'polygon' ? 0.3 : 0.25}
                listening={false}
              />
            )}
            {polygonHandles}
          </Group>
        );
      }
    }

    return null;
  }
);

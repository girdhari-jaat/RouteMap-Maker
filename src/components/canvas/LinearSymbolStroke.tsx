import React from 'react';
import { Group, Line } from 'react-konva';
import {
  LinearSymbolLineKind,
  computeOffsetPolylines,
  computeRailwayTies,
} from '../../utils/linearSymbols';

interface LinearSymbolStrokeProps {
  kind: LinearSymbolLineKind;
  points: number[];
  strokeWidth: number;
  tension?: number;
  hitStrokeWidth?: number;
  opacity?: number;
  listening?: boolean;
}

export const LinearSymbolStroke: React.FC<LinearSymbolStrokeProps> = React.memo(
  ({
    kind,
    points,
    strokeWidth,
    tension = 0,
    hitStrokeWidth,
    opacity = 1,
    listening = true,
  }) => {
    const w = Math.max(4, strokeWidth);

    if (kind === 'road') {
      const { left, right } = computeOffsetPolylines(points, w * 0.4);
      const edgeW = Math.max(0.75, w * 0.075);
      const centerW = Math.max(1.1, w * 0.1);
      return (
        <Group opacity={opacity} listening={listening}>
          {/* Outer slate-grey asphalt road body */}
          <Line
            points={points}
            stroke="#4f6372"
            strokeWidth={w}
            lineCap="butt"
            lineJoin="round"
            hitStrokeWidth={hitStrokeWidth}
            perfectDrawEnabled={false}
          />
          {/* Crisp white inner edge lines */}
          {left.length >= 4 && (
            <Line
              points={left}
              stroke="#f8fafc"
              strokeWidth={edgeW}
              lineCap="butt"
              lineJoin="round"
              listening={false}
              perfectDrawEnabled={false}
            />
          )}
          {right.length >= 4 && (
            <Line
              points={right}
              stroke="#f8fafc"
              strokeWidth={edgeW}
              lineCap="butt"
              lineJoin="round"
              listening={false}
              perfectDrawEnabled={false}
            />
          )}
          {/* Dashed white center lane divider */}
          <Line
            points={points}
            stroke="#f8fafc"
            strokeWidth={centerW}
            dash={[Math.max(7, w * 0.8), Math.max(6, w * 0.65)]}
            lineCap="butt"
            lineJoin="round"
            listening={false}
            perfectDrawEnabled={false}
          />
        </Group>
      );
    }

    if (kind === 'street') {
      const innerW = Math.max(2, w - Math.max(2, w * 0.28));
      return (
        <Group opacity={opacity} listening={listening}>
          {/* Outer orange border */}
          <Line
            points={points}
            stroke="#ea580c"
            strokeWidth={w}
            lineCap="round"
            lineJoin="round"
            hitStrokeWidth={hitStrokeWidth}
            perfectDrawEnabled={false}
          />
          {/* Inner yellow street fill */}
          <Line
            points={points}
            stroke="#fde047"
            strokeWidth={innerW}
            lineCap="round"
            lineJoin="round"
            listening={false}
            perfectDrawEnabled={false}
          />
        </Group>
      );
    }

    if (kind === 'canal') {
      return (
        <Group opacity={opacity} listening={listening}>
          {/* Outer deep blue banks */}
          <Line
            points={points}
            stroke="#1d4ed8"
            strokeWidth={w}
            lineCap="round"
            lineJoin="round"
            tension={tension}
            hitStrokeWidth={hitStrokeWidth}
            perfectDrawEnabled={false}
          />
          {/* Inner sky-blue water channel */}
          <Line
            points={points}
            stroke="#93c5fd"
            strokeWidth={Math.max(2, w * 0.6)}
            lineCap="round"
            lineJoin="round"
            tension={tension}
            listening={false}
            perfectDrawEnabled={false}
          />
          {/* Subtle flowing white center dashes */}
          <Line
            points={points}
            stroke="#eff6ff"
            strokeWidth={Math.max(1, w * 0.14)}
            dash={[Math.max(8, w * 1.1), Math.max(10, w * 1.4)]}
            lineCap="round"
            lineJoin="round"
            tension={tension}
            listening={false}
            perfectDrawEnabled={false}
          />
        </Group>
      );
    }

    if (kind === 'watercourse') {
      const { left, right } = computeOffsetPolylines(points, w * 0.28);
      return (
        <Group opacity={opacity} listening={listening}>
          {/* Warm earthy-brown banks (clearly distinct from slate Road) */}
          <Line
            points={points}
            stroke="#8c6239"
            strokeWidth={w}
            lineCap="round"
            lineJoin="round"
            hitStrokeWidth={hitStrokeWidth}
            perfectDrawEnabled={false}
          />
          {/* Bright aqua water channel */}
          <Line
            points={points}
            stroke="#67e8f9"
            strokeWidth={Math.max(2.6, w - 2.4)}
            lineCap="round"
            lineJoin="round"
            listening={false}
            perfectDrawEnabled={false}
          />
          {/* Subtle teal inner current ripples */}
          {left.length >= 4 && (
            <Line
              points={left}
              stroke="#0e7490"
              strokeWidth={Math.max(0.75, w * 0.08)}
              dash={[3, 4.5]}
              opacity={0.55}
              lineCap="round"
              lineJoin="round"
              listening={false}
              perfectDrawEnabled={false}
            />
          )}
          {right.length >= 4 && (
            <Line
              points={right}
              stroke="#0e7490"
              strokeWidth={Math.max(0.75, w * 0.08)}
              dash={[3, 4.5]}
              opacity={0.55}
              lineCap="round"
              lineJoin="round"
              listening={false}
              perfectDrawEnabled={false}
            />
          )}
          {/* Crisp light-cyan center flow dashes */}
          <Line
            points={points}
            stroke="#ecfeff"
            strokeWidth={Math.max(1, w * 0.13)}
            dash={[Math.max(6, w * 0.65), Math.max(7, w * 0.8)]}
            lineCap="round"
            lineJoin="round"
            listening={false}
            perfectDrawEnabled={false}
          />
        </Group>
      );
    }

    // railway
    const railHalf = w * 0.36;
    const railStroke = Math.max(1.4, w * 0.17);
    const tieHalf = w * 0.62;
    const tieSpacing = Math.max(8, w * 0.92);
    const tieStroke = Math.max(1.2, w * 0.15);
    const { left, right } = computeOffsetPolylines(points, railHalf);
    const ties = computeRailwayTies(points, tieSpacing, tieHalf);

    return (
      <Group opacity={opacity} listening={listening}>
        {/* Invisible wide hit line so railway is easy to tap & select */}
        {listening && (
          <Line
            points={points}
            stroke="transparent"
            strokeWidth={Math.max(14, w + 4)}
            hitStrokeWidth={hitStrokeWidth}
            lineCap="round"
            lineJoin="round"
          />
        )}
        {/* Perpendicular sleeper ties */}
        {ties.map((seg, i) => (
          <Line
            key={i}
            points={seg}
            stroke="#111827"
            strokeWidth={tieStroke}
            lineCap="round"
            listening={false}
            perfectDrawEnabled={false}
          />
        ))}
        {/* Parallel steel rails */}
        {left.length >= 4 && (
          <Line
            points={left}
            stroke="#111827"
            strokeWidth={railStroke}
            lineCap="round"
            lineJoin="round"
            listening={false}
            perfectDrawEnabled={false}
          />
        )}
        {right.length >= 4 && (
          <Line
            points={right}
            stroke="#111827"
            strokeWidth={railStroke}
            lineCap="round"
            lineJoin="round"
            listening={false}
            perfectDrawEnabled={false}
          />
        )}
      </Group>
    );
  }
);

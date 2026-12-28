import React from 'react';
import { Circle, Ellipse, Group, Line, Path, Rect, Text } from 'react-konva';
import { HouseStatus, SymbolKind } from '../../types/map';

interface KonvaSymbolGraphicProps {
  kind: SymbolKind;
  size: number;
  strokeColor?: string;
  fillColor?: string;
}

/**
 * Pure vector Konva symbol renderer (base virtual coordinate box 32x32 centered at 0,0).
 * Crisp at any zoom level and during 3x DPI PNG / PDF export with zero async image races.
 */
export const KonvaSymbolGraphic: React.FC<KonvaSymbolGraphicProps> = React.memo(
  ({ kind, size, strokeColor, fillColor }) => {
    const scale = size / 32;

    return (
      <Group scaleX={scale} scaleY={scale} offsetX={16} offsetY={16}>
        {kind === 'house_hold' && (
          <>
            <Rect
              x={6}
              y={14}
              width={20}
              height={13.5}
              fill={fillColor || '#fff8f1'}
              stroke={strokeColor || '#b87344'}
              strokeWidth={1.8}
            />
            <Line
              points={[3, 15, 16, 4.5, 29, 15]}
              stroke={strokeColor || '#b87344'}
              strokeWidth={2.2}
              lineCap="round"
              lineJoin="round"
            />
            <Rect
              x={13}
              y={19.5}
              width={6}
              height={8}
              fill={fillColor || '#fff8f1'}
              stroke={strokeColor || '#b87344'}
              strokeWidth={1.4}
            />
            <Rect
              x={8.2}
              y={17}
              width={3.2}
              height={3.2}
              fill="#fff"
              stroke={strokeColor || '#b87344'}
              strokeWidth={1.1}
            />
            <Rect
              x={20.6}
              y={17}
              width={3.2}
              height={3.2}
              fill="#fff"
              stroke={strokeColor || '#b87344'}
              strokeWidth={1.1}
            />
          </>
        )}

        {kind === 'settlement' && (
          <Group>
            {/* Left small house */}
            <Rect x={2.5} y={13} width={10.5} height={8.5} fill="#fdecd8" stroke="#b87344" strokeWidth={1.2} />
            <Line points={[0.5, 14, 7.7, 7.5, 15, 14]} stroke="#b87344" strokeWidth={1.5} lineJoin="round" />
            {/* Right small house */}
            <Rect x={19} y={13} width={10.5} height={8.5} fill="#fdecd8" stroke="#b87344" strokeWidth={1.2} />
            <Line points={[17, 14, 24.2, 7.5, 31.5, 14]} stroke="#b87344" strokeWidth={1.5} lineJoin="round" />
            {/* Center front house */}
            <Rect x={9} y={17} width={14} height={9.5} fill="#fff8f1" stroke="#b87344" strokeWidth={1.4} />
            <Line points={[6.5, 18, 16, 10, 25.5, 18]} stroke="#b87344" strokeWidth={1.8} lineJoin="round" />
            <Rect x={14} y={21} width={4} height={5.5} fill="#fff8f1" stroke="#b87344" strokeWidth={1.1} />
          </Group>
        )}

        {kind === 'cvs' && (
          <Group>
            <Circle x={16} y={16} radius={14} fill="#7f4ca5" />
            <Circle x={16} y={10.5} radius={2.6} fill="#ffffff" />
            <Path
              data="M 12.4 22.5 L 12.4 17 A 3.6 3.6 0 0 1 19.6 17 L 19.6 22.5"
              stroke="#ffffff"
              strokeWidth={2.2}
              lineCap="round"
            />
            <Circle x={9.2} y={12.5} radius={2} fill="#ffffff" />
            <Path
              data="M 6.8 22.5 L 6.8 18 A 2.5 2.5 0 0 1 11.2 16"
              stroke="#ffffff"
              strokeWidth={1.8}
              lineCap="round"
            />
            <Circle x={22.8} y={12.5} radius={2} fill="#ffffff" />
            <Path
              data="M 25.2 22.5 L 25.2 18 A 2.5 2.5 0 0 0 20.8 16"
              stroke="#ffffff"
              strokeWidth={1.8}
              lineCap="round"
            />
          </Group>
        )}

        {kind === 'shop' && (
          <Group>
            <Rect x={3} y={3} width={26} height={26} cornerRadius={4} fill="#1d4ed8" />
            <Path
              data="M 7 10 L 10 10 L 12.2 19.5 L 22.2 19.5 L 24.2 13 L 11 13"
              stroke="#ffffff"
              strokeWidth={2}
              lineCap="round"
              lineJoin="round"
            />
            <Circle x={13.5} y={23.5} radius={1.8} fill="#ffffff" />
            <Circle x={21} y={23.5} radius={1.8} fill="#ffffff" />
          </Group>
        )}

        {kind === 'mosque' && (
          <Group>
            <Rect x={6} y={18} width={20} height={10} fill="#111827" />
            <Rect x={4.5} y={7} width={3.4} height={21} fill="#111827" />
            <Path data="M 4 7 L 6.2 3 L 8.4 7 Z" fill="#111827" />
            <Rect x={24.1} y={7} width={3.4} height={21} fill="#111827" />
            <Path data="M 23.6 7 L 25.8 3 L 28 7 Z" fill="#111827" />
            <Path
              data="M 10 18 C 10 13 12.5 10 16 8.5 C 19.5 10 22 13 22 18 Z"
              fill="#111827"
            />
            <Line points={[16, 5.5, 16, 9]} stroke="#111827" strokeWidth={1.6} />
            <Path
              data="M 13.8 28 L 13.8 23.8 A 2.2 2.2 0 0 1 18.2 23.8 L 18.2 28 Z"
              fill="#ffffff"
            />
          </Group>
        )}

        {kind === 'dargah' && (
          <Group>
            <Rect x={5} y={6} width={2.8} height={22} fill="#111827" />
            <Rect x={24.2} y={6} width={2.8} height={22} fill="#111827" />
            <Rect x={5} y={11} width={22} height={3.2} fill="#111827" />
            <Path data="M 10 11 C 10 8 12.5 6 16 6 C 19.5 6 22 8 22 11 Z" fill="#111827" />
            <Rect x={11} y={21} width={10} height={7} fill="#111827" />
            <Rect x={12.5} y={18.5} width={7} height={3} fill="#111827" />
            <Path data="M 6.4 6 L 6.4 2.5 L 10.5 4.2 Z" fill="#16803c" />
            <Path data="M 25.6 6 L 25.6 2.5 L 29.5 4.2 Z" fill="#16803c" />
          </Group>
        )}

        {kind === 'temple' && (
          <Group>
            <Path
              data="M 7 27 L 7 18 L 11 14 L 13.5 9 L 16 5.5 L 18.5 9 L 21 14 L 25 18 L 25 27 Z"
              fill="#fef2f2"
              stroke="#dc2626"
              strokeWidth={2}
              lineJoin="round"
            />
            <Line points={[16, 1.5, 16, 5.5]} stroke="#dc2626" strokeWidth={1.8} />
            <Path data="M 16 2 L 21.5 3.6 L 16 5 Z" fill="#dc2626" />
            <Path data="M 13 27 L 13 22 A 3 3 0 0 1 19 22 L 19 27 Z" fill="#dc2626" />
            <Line points={[9, 18, 23, 18]} stroke="#dc2626" strokeWidth={1.4} />
          </Group>
        )}

        {kind === 'school' && (
          <Group>
            <Rect x={7} y={14} width={16} height={13} fill="#ffffff" stroke="#111827" strokeWidth={1.8} />
            <Line points={[4, 15, 15, 6.8, 26, 15]} stroke="#111827" strokeWidth={2} lineJoin="round" />
            <Text
              x={7}
              y={15}
              width={16}
              height={12}
              text="S"
              fontSize={11}
              fontStyle="bold"
              fontFamily="DM Sans, sans-serif"
              fill="#111827"
              align="center"
              verticalAlign="middle"
            />
            <Line points={[25, 5.5, 25, 15]} stroke="#111827" strokeWidth={1.5} />
            <Path data="M 25 5.5 L 30.8 7.8 L 25 10.2 Z" fill="#16803c" />
          </Group>
        )}

        {kind === 'health_house' && (
          <Group>
            <Path
              data="M 19.5 3.8 A 4.8 4.8 0 1 0 19.5 11.4 A 3.9 3.9 0 1 1 19.5 3.8 Z"
              fill="#111827"
            />
            <Circle x={19.6} y={7.6} radius={1.3} fill="#dc2626" />
            <Rect x={7} y={16} width={18} height={11} fill="#ffffff" stroke="#111827" strokeWidth={1.8} />
            <Line points={[4, 17, 16, 9, 28, 17]} stroke="#111827" strokeWidth={2} lineJoin="round" />
            <Path data="M 13 27 L 13 21 L 19 21 L 19 27" stroke="#111827" strokeWidth={1.6} />
          </Group>
        )}

        {kind === 'mmp' && (
          <Group>
            <Ellipse
              x={16}
              y={16}
              radiusX={15}
              radiusY={11}
              fill="#ffffff"
              stroke="#1d4ed8"
              strokeWidth={1.6}
              dash={[3, 2]}
            />
            <Path
              data="M 16 7 L 9.5 17.5 L 22.5 17.5 Z"
              fill="rgba(234,122,31,0.85)"
              stroke="#b87344"
              strokeWidth={1}
            />
            <Text
              x={1}
              y={18}
              width={30}
              height={9}
              text="MMP"
              fontSize={7.2}
              fontStyle="bold"
              fontFamily="DM Sans, sans-serif"
              fill="#1d3c78"
              align="center"
            />
          </Group>
        )}

        {kind === 'start_house' && (
          <Group>
            <Circle x={16} y={16} radius={13.5} fill="#1129c6" />
            <Line
              points={[8.5, 16, 21.5, 16]}
              stroke="#ffffff"
              strokeWidth={3}
              lineCap="round"
            />
            <Line
              points={[16.5, 10.5, 22, 16, 16.5, 21.5]}
              stroke="#ffffff"
              strokeWidth={3}
              lineCap="round"
              lineJoin="round"
            />
          </Group>
        )}

        {kind === 'end_house' && (
          <Group>
            <Circle x={16} y={16} radius={13} fill="#ffffff" stroke="#7f4ca5" strokeWidth={2.5} />
            <Circle x={16} y={16} radius={8} fill="#ffffff" stroke="#7f4ca5" strokeWidth={2} />
            <Circle x={16} y={16} radius={3} fill="#7f4ca5" />
          </Group>
        )}

        {kind === 'tree' && (
          <Group>
            <Rect x={14.2} y={19} width={3.6} height={9.5} fill="#8b5a2b" />
            <Circle x={16} y={12.5} radius={7.5} fill="rgba(74,222,128,0.65)" stroke="#16803c" strokeWidth={1.6} />
            <Circle x={11.2} y={15.5} radius={4.6} fill="rgba(74,222,128,0.65)" stroke="#16803c" strokeWidth={1.4} />
            <Circle x={20.8} y={15.5} radius={4.6} fill="rgba(74,222,128,0.65)" stroke="#16803c" strokeWidth={1.4} />
          </Group>
        )}

        {kind === 'water_tank' && (
          <Group>
            <Line points={[10, 15, 8, 28]} stroke="#1d4ed8" strokeWidth={2} />
            <Line points={[22, 15, 24, 28]} stroke="#1d4ed8" strokeWidth={2} />
            <Line points={[9, 22, 23, 22]} stroke="#1d4ed8" strokeWidth={1.4} />
            <Rect x={7} y={6} width={18} height={10} cornerRadius={2} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.8} />
            <Ellipse x={16} y={6} radiusX={9} radiusY={2.2} fill="#93c5fd" stroke="#1d4ed8" strokeWidth={1.4} />
          </Group>
        )}

        {kind === 'madarsa' && (
          <Group>
            <Path
              data="M 12.2 11.5 C 12.2 8.2 14 6.5 16 5.5 C 18 6.5 19.8 8.2 19.8 11.5 Z"
              fill="#166534"
            />
            <Line points={[16, 2.5, 16, 5.8]} stroke="#166534" strokeWidth={1.6} />
            <Rect
              x={6.5}
              y={15}
              width={19}
              height={12.5}
              fill="#f0fdf4"
              stroke="#166534"
              strokeWidth={1.8}
            />
            <Line
              points={[4, 16, 16, 7.5, 28, 16]}
              stroke="#166534"
              strokeWidth={2}
              lineJoin="round"
            />
            <Text
              x={6.5}
              y={15.5}
              width={19}
              height={12}
              text="M"
              fontSize={10.5}
              fontStyle="bold"
              fontFamily="DM Sans, sans-serif"
              fill="#166534"
              align="center"
              verticalAlign="middle"
            />
          </Group>
        )}

        {kind === 'health_facility' && (
          <Group>
            <Rect
              x={4.5}
              y={10}
              width={23}
              height={17.5}
              cornerRadius={2}
              fill="#fef2f2"
              stroke="#1e3a8a"
              strokeWidth={1.8}
            />
            <Rect
              x={9.5}
              y={4.5}
              width={13}
              height={6}
              cornerRadius={1}
              fill="#1e3a8a"
            />
            <Text
              x={9.5}
              y={4.5}
              width={13}
              height={6}
              text="TSC"
              fontSize={4.8}
              fontStyle="bold"
              fontFamily="DM Sans, sans-serif"
              fill="#ffffff"
              align="center"
              verticalAlign="middle"
            />
            <Line points={[16, 14, 16, 23]} stroke="#dc2626" strokeWidth={3} lineCap="round" />
            <Line points={[11.5, 18.5, 20.5, 18.5]} stroke="#dc2626" strokeWidth={3} lineCap="round" />
          </Group>
        )}

        {kind === 'brick_kiln' && (
          <Group>
            <Circle x={19} y={4.5} radius={2} fill="rgba(148,163,184,0.65)" />
            <Circle x={22.5} y={3} radius={1.5} fill="rgba(148,163,184,0.5)" />
            <Path
              data="M 13.5 18.5 L 14.8 6.5 L 17.2 6.5 L 18.5 18.5 Z"
              fill="#9a3412"
              stroke="#7c2d12"
              strokeWidth={1.2}
            />
            <Ellipse
              x={16}
              y={23}
              radiusX={12.5}
              radiusY={5.8}
              fill="#fde68a"
              stroke="#9a3412"
              strokeWidth={1.8}
            />
            <Line points={[7, 22.5, 25, 22.5]} stroke="#b45309" strokeWidth={1.1} />
            <Line points={[10, 25.5, 22, 25.5]} stroke="#b45309" strokeWidth={1.1} />
          </Group>
        )}

        {kind === 'garden' && (
          <Group>
            <Rect
              x={1.5}
              y={5}
              width={29}
              height={21}
              cornerRadius={6}
              fill="#dcfce7"
              stroke="#16a34a"
              strokeWidth={1.6}
              dash={[3, 2]}
            />
            <Circle x={9.5} y={15} radius={4.2} fill="#4ade80" stroke="#15803d" strokeWidth={1.2} />
            <Circle x={16} y={11.5} radius={3.6} fill="#22c55e" stroke="#15803d" strokeWidth={1.2} />
            <Circle x={22.5} y={15} radius={4.2} fill="#4ade80" stroke="#15803d" strokeWidth={1.2} />
            <Circle x={16} y={19.5} radius={3.1} fill="#86efac" stroke="#15803d" strokeWidth={1.1} />
          </Group>
        )}

        {kind === 'hill' && (
          <Group>
            <Path
              data="M 1 25 L 10.5 9.5 L 17.5 19 L 23 11.5 L 31 25 Z"
              fill="rgba(245,207,166,0.9)"
              stroke="#b45309"
              strokeWidth={1.7}
              lineJoin="round"
            />
            <Line points={[7.8, 14.2, 10.5, 9.5, 13.5, 14]} stroke="#92400e" strokeWidth={1.2} lineCap="round" />
            <Line points={[20.5, 15, 23, 11.5, 25.8, 15.5]} stroke="#92400e" strokeWidth={1.2} lineCap="round" />
          </Group>
        )}

        {kind === 'watercourse' && (
          <Group>
            <Path
              data="M 1 20 C 6 10 12 24 16 15 C 21 6 26 19 31 10"
              stroke="#0284c7"
              strokeWidth={3.4}
              lineCap="round"
            />
            <Path
              data="M 1 20 C 6 10 12 24 16 15 C 21 6 26 19 31 10"
              stroke="#bae6fd"
              strokeWidth={1.2}
              lineCap="round"
              dash={[3, 3]}
            />
          </Group>
        )}

        {kind === 'canal' && (
          <Group>
            <Path
              data="M 1 19 C 7 11 13 23 18 16 C 23 9 27 17 31 12"
              stroke="#1d4ed8"
              strokeWidth={7.8}
              lineCap="round"
            />
            <Path
              data="M 1 19 C 7 11 13 23 18 16 C 23 9 27 17 31 12"
              stroke="#93c5fd"
              strokeWidth={4.6}
              lineCap="round"
            />
            <Path
              data="M 4 17.2 C 8 13.5 13 19.2 17.5 15.5"
              stroke="#eff6ff"
              strokeWidth={1}
              lineCap="round"
            />
            <Path
              data="M 21.5 13.5 C 25 11 27.5 14 29.5 12.5"
              stroke="#eff6ff"
              strokeWidth={1}
              lineCap="round"
            />
          </Group>
        )}

        {kind === 'compass' && (
          <CompassGraphic size={32} />
        )}
      </Group>
    );
  }
);

export const CompassGraphic: React.FC<{ size?: number }> = React.memo(({ size = 112 }) => {
  const s = size / 112;
  return (
    <Group scaleX={s} scaleY={s}>
      {/* N / S / E / W labels */}
      <Text x={-16} y={-58} width={32} text="N" fontSize={16} fontStyle="bold" fill="#111827" align="center" fontFamily="DM Sans, sans-serif" />
      <Text x={-16} y={42} width={32} text="S" fontSize={16} fontStyle="bold" fill="#111827" align="center" fontFamily="DM Sans, sans-serif" />
      <Text x={41} y={-8} width={22} text="E" fontSize={16} fontStyle="bold" fill="#111827" align="center" fontFamily="DM Sans, sans-serif" />
      <Text x={-64} y={-8} width={22} text="W" fontSize={16} fontStyle="bold" fill="#111827" align="center" fontFamily="DM Sans, sans-serif" />

      {/* Horizontal and vertical directional shafts with arrowheads */}
      <Line points={[0, -34, 0, 34]} stroke="#111827" strokeWidth={1.6} />
      <Line points={[-34, 0, 34, 0]} stroke="#111827" strokeWidth={1.6} />
      <Path data="M 0 -38 L -3.5 -30 L 3.5 -30 Z" fill="#111827" />
      <Path data="M 0 38 L -3.5 30 L 3.5 30 Z" fill="#111827" />
      <Path data="M 38 0 L 30 -3.5 L 30 3.5 Z" fill="#111827" />
      <Path data="M -38 0 L -30 -3.5 L -30 3.5 Z" fill="#111827" />

      {/* Concentric pink-tinted ring matching Reference 3 */}
      <Circle x={0} y={0} radius={16} fill="#f3f4f6" stroke="#c8237e" strokeWidth={1.2} opacity={0.9} />
      <Circle x={0} y={0} radius={13} fill="transparent" stroke="#111827" strokeWidth={1} />

      {/* 4-point star diamond */}
      <Path
        data="M 0 -13 L 3.6 -3.6 L 13 0 L 3.6 3.6 L 0 13 L -3.6 3.6 L -13 0 L -3.6 -3.6 Z"
        fill="#d1d5db"
        stroke="#111827"
        strokeWidth={1.2}
      />
      <Path data="M 0 -13 L 3.6 -3.6 L 0 0 Z" fill="#111827" opacity={0.35} />
    </Group>
  );
});

export function getHouseStatusColors(status: HouseStatus): {
  stroke: string;
  fill: string;
  badgeColor: string | null;
  badgeText: string | null;
} {
  switch (status) {
    case 'start':
      return { stroke: '#1129c6', fill: '#dbeafe', badgeColor: '#1129c6', badgeText: 'S' };
    case 'end':
      return { stroke: '#dc1e1e', fill: '#fee2e2', badgeColor: '#dc1e1e', badgeText: 'E' };
    case 'refusal':
      return { stroke: '#dc2626', fill: '#fef2f2', badgeColor: '#dc2626', badgeText: 'R' };
    case 'locked':
      return { stroke: '#6b7280', fill: '#f3f4f6', badgeColor: '#4b5563', badgeText: 'L' };
    case 'cvs':
      return { stroke: '#7f4ca5', fill: '#f3e8ff', badgeColor: '#7f4ca5', badgeText: 'C' };
    default:
      return { stroke: '#b87344', fill: '#fff8f1', badgeColor: null, badgeText: null };
  }
}

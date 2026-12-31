import React from 'react';
import { Circle, Ellipse, Group, Line, Path, Rect, Text } from 'react-konva';
import { getCompassOrientation } from '../../constants/template';
import { HouseStatus, MapDirection, SymbolKind } from '../../types/map';

interface KonvaSymbolGraphicProps {
  kind: SymbolKind;
  size: number;
  strokeColor?: string;
  fillColor?: string;
  label?: string;
}

/**
 * Pure vector Konva symbol renderer (base virtual coordinate box 32x32 centered at 0,0).
 * Crisp at any zoom level and during 3x DPI PNG / PDF export with zero async image races.
 */
export const KonvaSymbolGraphic: React.FC<KonvaSymbolGraphicProps> = React.memo(
  ({ kind, size, strokeColor, fillColor, label }) => {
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
            {/* Cream storefront wall */}
            <Rect x={5} y={14} width={22} height={12} fill="#f5ddb3" stroke="#2d4154" strokeWidth={1.2} />
            {/* Left blue shop window with glass highlight */}
            <Rect x={7.5} y={16.8} width={9} height={6.2} fill="#6fa3c2" stroke="#2d4154" strokeWidth={1.1} />
            <Path data="M 8.3 22.3 L 12.5 17.5 L 15 17.5 L 10.8 22.3 Z" fill="#bce0f0" opacity={0.85} />
            {/* Right dark slate door */}
            <Rect x={18.6} y={16.8} width={6} height={9.2} fill="#2f485e" stroke="#2d4154" strokeWidth={1} />
            {/* Striped scalloped awning (red-orange & cream) */}
            <Path data="M 5 8.5 L 3 13.8 A 2.6 2.6 0 0 0 8.2 13.8 L 9.6 8.5 Z" fill="#cf4a38" stroke="#2d4154" strokeWidth={0.9} lineJoin="round" />
            <Path data="M 9.6 8.5 L 8.2 13.8 A 2.6 2.6 0 0 0 13.4 13.8 L 13.8 8.5 Z" fill="#fef1d6" stroke="#2d4154" strokeWidth={0.9} lineJoin="round" />
            <Path data="M 13.8 8.5 L 13.4 13.8 A 2.6 2.6 0 0 0 18.6 13.8 L 18.2 8.5 Z" fill="#cf4a38" stroke="#2d4154" strokeWidth={0.9} lineJoin="round" />
            <Path data="M 18.2 8.5 L 18.6 13.8 A 2.6 2.6 0 0 0 23.8 13.8 L 22.4 8.5 Z" fill="#fef1d6" stroke="#2d4154" strokeWidth={0.9} lineJoin="round" />
            <Path data="M 22.4 8.5 L 23.8 13.8 A 2.6 2.6 0 0 0 29 13.8 L 27 8.5 Z" fill="#cf4a38" stroke="#2d4154" strokeWidth={0.9} lineJoin="round" />
            {/* Top fascia bar & base ledge */}
            <Rect x={3.5} y={5} width={25} height={3.5} cornerRadius={0.6} fill="#2d4154" />
            <Rect x={3.5} y={25.5} width={25} height={2} cornerRadius={0.6} fill="#2d4154" />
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
          <Group x={16} scaleX={0.9} offsetX={16}>
            <Rect x={3.6} y={14} width={22.4} height={13} fill="#ffffff" stroke="#111827" strokeWidth={1.8} />
            <Line points={[0.8, 15, 14.8, 6.8, 28.8, 15]} stroke="#111827" strokeWidth={2} lineJoin="round" />
            <Text
              x={3.6}
              y={15}
              width={22.4}
              height={12}
              text="S"
              fontSize={11}
              fontStyle="bold"
              fontFamily="DM Sans, sans-serif"
              fill="#111827"
              align="center"
              verticalAlign="middle"
            />
            <Line points={[26.6, 5.5, 26.6, 15]} stroke="#111827" strokeWidth={1.5} />
            <Path data="M 26.6 5.5 L 31.6 7.8 L 26.6 10.2 Z" fill="#16803c" />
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
            <Text
              x={2}
              y={2}
              width={28}
              height={28}
              text="S"
              fontSize={17.5}
              fontStyle="bold"
              fontFamily="DM Sans, sans-serif"
              fill="#ffffff"
              align="center"
              verticalAlign="middle"
            />
          </Group>
        )}

        {kind === 'end_house' && (
          <Group>
            <Circle x={16} y={16} radius={13} fill="#ffffff" stroke="#dc1e1e" strokeWidth={2.6} />
            <Text
              x={2}
              y={2}
              width={28}
              height={28}
              text="E"
              fontSize={16.5}
              fontStyle="bold"
              fontFamily="DM Sans, sans-serif"
              fill="#dc1e1e"
              align="center"
              verticalAlign="middle"
            />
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
            {/* Left tall minaret */}
            <Rect x={4.5} y={9.5} width={3.2} height={18.5} fill="#b8bcc2" stroke="#4b5563" strokeWidth={0.9} />
            <Rect x={4} y={12} width={4.2} height={1.4} fill="#6b7280" />
            <Rect x={4} y={16.5} width={4.2} height={1.4} fill="#6b7280" />
            <Path data="M 4.5 9.5 L 6.1 4.5 L 7.7 9.5 Z" fill="#6b7280" stroke="#4b5563" strokeWidth={0.7} />
            <Line points={[6.1, 2.5, 6.1, 4.8]} stroke="#374151" strokeWidth={1} />
            {/* Central raised dome & flag */}
            <Path
              data="M 12.2 17 C 12.2 12 14.5 9.2 17.5 8.5 C 20.5 9.2 22.8 12 22.8 17 Z"
              fill="#b8bcc2"
              stroke="#4b5563"
              strokeWidth={1}
            />
            <Line points={[17.5, 5.8, 17.5, 8.8]} stroke="#374151" strokeWidth={1} />
            <Rect x={17.5} y={6} width={2.4} height={1.6} fill="#4b5563" />
            {/* Main building facade */}
            <Rect x={4} y={17} width={25} height={11} fill="#d1d5db" stroke="#4b5563" strokeWidth={1.1} />
            {/* Left wing windows (2x3) */}
            <Rect x={5.5} y={18.6} width={1.8} height={1.8} fill="#f8fafc" stroke="#6b7280" strokeWidth={0.5} />
            <Rect x={8.2} y={18.6} width={1.8} height={1.8} fill="#f8fafc" stroke="#6b7280" strokeWidth={0.5} />
            <Rect x={5.5} y={21.5} width={1.8} height={1.8} fill="#f8fafc" stroke="#6b7280" strokeWidth={0.5} />
            <Rect x={8.2} y={21.5} width={1.8} height={1.8} fill="#f8fafc" stroke="#6b7280" strokeWidth={0.5} />
            <Rect x={5.5} y={24.4} width={1.8} height={1.8} fill="#f8fafc" stroke="#6b7280" strokeWidth={0.5} />
            <Rect x={8.2} y={24.4} width={1.8} height={1.8} fill="#f8fafc" stroke="#6b7280" strokeWidth={0.5} />
            {/* Right wing windows (2x3) */}
            <Rect x={23.8} y={18.6} width={1.8} height={1.8} fill="#f8fafc" stroke="#6b7280" strokeWidth={0.5} />
            <Rect x={26.2} y={18.6} width={1.8} height={1.8} fill="#f8fafc" stroke="#6b7280" strokeWidth={0.5} />
            <Rect x={23.8} y={21.5} width={1.8} height={1.8} fill="#f8fafc" stroke="#6b7280" strokeWidth={0.5} />
            <Rect x={26.2} y={21.5} width={1.8} height={1.8} fill="#f8fafc" stroke="#6b7280" strokeWidth={0.5} />
            <Rect x={23.8} y={24.4} width={1.8} height={1.8} fill="#f8fafc" stroke="#6b7280" strokeWidth={0.5} />
            <Rect x={26.2} y={24.4} width={1.8} height={1.8} fill="#f8fafc" stroke="#6b7280" strokeWidth={0.5} />
            {/* Central arched portal */}
            <Rect x={11.5} y={17} width={11} height={11} fill="#b8bcc2" stroke="#4b5563" strokeWidth={0.9} />
            <Path
              data="M 13.5 28 L 13.5 22.8 A 3.5 3.5 0 0 1 20.5 22.8 L 20.5 28 Z"
              fill="#8f959e"
              stroke="#4b5563"
              strokeWidth={0.8}
            />
          </Group>
        )}

        {kind === 'health_facility' && (
          <Group>
            {/* 5-way radiating white compass arrows */}
            <Path
              data="M 16 1.5 L 18.8 5.2 L 17.3 5.2 L 17.3 9 L 21.8 6.8 L 22.5 5.2 L 26.8 6.5 L 24.4 10.2 L 23.6 9.1 L 20.6 12 L 24.6 13.8 L 26 12.8 L 27.6 17 L 23.1 17.6 L 23.4 16.3 L 19.8 15.6 L 20.8 19.4 L 22.1 19.9 L 19.4 23.4 L 16.8 19.8 L 16 20 L 15.2 19.8 L 12.6 23.4 L 9.9 19.9 L 11.2 19.4 L 12.2 15.6 L 8.6 16.3 L 8.9 17.6 L 4.4 17 L 6 12.8 L 7.4 13.8 L 11.4 12 L 8.4 9.1 L 7.6 10.2 L 5.2 6.5 L 9.5 5.2 L 10.2 6.8 L 14.7 9 L 14.7 5.2 L 13.2 5.2 Z"
              fill="#ffffff"
              stroke="#cbd5e1"
              strokeWidth={0.9}
              lineJoin="round"
            />
            {/* Inner light grey ring */}
            <Circle x={16} y={13.5} radius={6.4} fill="#e5e7eb" stroke="#9ca3af" strokeWidth={0.7} />
            {/* Bold red crescent */}
            <Path
              data="M 17.6 9.4 A 4.4 4.4 0 1 0 17.6 17.6 A 3.4 3.4 0 1 1 17.6 9.4 Z"
              fill="#dc2626"
            />
            {/* Red star */}
            <Path
              data="M 17.6 11.6 L 18.1 12.9 L 19.5 12.9 L 18.4 13.7 L 18.8 15 L 17.6 14.2 L 16.4 15 L 16.8 13.7 L 15.7 12.9 L 17.1 12.9 Z"
              fill="#dc2626"
            />
            {/* Blue TSC label */}
            <Text
              x={1}
              y={23.2}
              width={30}
              height={8}
              text="TSC"
              fontSize={7.8}
              fontStyle="bold"
              fontFamily="DM Sans, sans-serif"
              fill="#1d4ed8"
              align="center"
            />
          </Group>
        )}

        {kind === 'brick_kiln' && (
          <Group>
            {/* Smoke plume drifting right */}
            <Path
              data="M 13.2 6.2 C 13.5 3.8 16.5 3.5 19.5 3 C 22 2.6 24.5 2 26.5 2.4 C 24 3.8 21 4.8 18 5.4 C 16 5.8 14.8 6.4 14 7 Z"
              fill="rgba(107,114,128,0.65)"
            />
            {/* Tall slender tapered grey chimney */}
            <Path
              data="M 11.6 22.8 L 12.4 7 L 14.4 7 L 15.2 22.8 Z"
              fill="#9ca3af"
              stroke="#4b5563"
              strokeWidth={1}
              lineJoin="round"
            />
            <Rect x={12} y={6.6} width={2.8} height={1.2} fill="#6b7280" stroke="#4b5563" strokeWidth={0.6} />
            {/* Rectangular masonry base with vertical vent slots */}
            <Rect x={10.2} y={22.8} width={6.4} height={6} fill="#e5e7eb" stroke="#4b5563" strokeWidth={1.1} />
            <Line points={[11.8, 23.2, 11.8, 28.4]} stroke="#4b5563" strokeWidth={0.9} />
            <Line points={[13.4, 23.2, 13.4, 28.4]} stroke="#4b5563" strokeWidth={0.9} />
            <Line points={[15, 23.2, 15, 28.4]} stroke="#4b5563" strokeWidth={0.9} />
          </Group>
        )}

        {kind === 'garden' && (
          <Group>
            <Rect
              x={1.5}
              y={3}
              width={29}
              height={26}
              cornerRadius={4.5}
              fill="#dcfce7"
              stroke="#15803d"
              strokeWidth={1.3}
              dash={[2.6, 1.8]}
            />
            {/* Cross garden walking paths */}
            <Rect x={2.2} y={14.5} width={27.6} height={3} fill="#fef3c7" stroke="#d6c297" strokeWidth={0.4} />
            <Rect x={14.5} y={3.7} width={3} height={24.6} fill="#fef3c7" stroke="#d6c297" strokeWidth={0.4} />
            {/* Central circular plaza & fountain */}
            <Circle x={16} y={16} radius={4.5} fill="#fef3c7" stroke="#b8a57d" strokeWidth={0.6} />
            <Circle x={16} y={16} radius={3.2} fill="#7dd3fc" stroke="#0284c7" strokeWidth={0.8} />
            <Circle x={16} y={16} radius={1.2} fill="#ffffff" />
            {/* Corner trees & flower beds */}
            <Circle x={7.8} y={9.2} radius={3.3} fill="#22c55e" stroke="#15803d" strokeWidth={0.9} />
            <Circle x={7.1} y={8.5} radius={1.3} fill="#86efac" />
            <Circle x={24.2} y={9.2} radius={3.0} fill="#4ade80" stroke="#15803d" strokeWidth={0.9} />
            <Circle x={23.4} y={8.5} radius={0.85} fill="#f43f5e" />
            <Circle x={25.1} y={9.7} radius={0.85} fill="#f43f5e" />
            <Circle x={7.8} y={22.8} radius={3.0} fill="#4ade80" stroke="#15803d" strokeWidth={0.9} />
            <Circle x={7.0} y={22.2} radius={0.85} fill="#f59e0b" />
            <Circle x={8.6} y={23.4} radius={0.85} fill="#f59e0b" />
            <Circle x={24.2} y={22.8} radius={3.3} fill="#22c55e" stroke="#15803d" strokeWidth={0.9} />
            <Circle x={23.5} y={22.1} radius={1.3} fill="#86efac" />
          </Group>
        )}

        {kind === 'hill' && (
          <Group>
            {/* Base sunlit ochre ridge */}
            <Path
              data="M 1.5 23.5 L 7.5 18 L 12 19.5 L 18.5 13.5 L 24 16.5 L 30.5 21.5 L 21.5 25 L 11 26 Z"
              fill="#eab36f"
              stroke="#7c4a1d"
              strokeWidth={0.9}
              lineJoin="round"
            />
            {/* Sunlit left ridge faces */}
            <Path data="M 3 23 L 7.5 18 L 9 23.2 Z" fill="#f7d5a8" />
            <Path data="M 11.5 24 L 18.5 13.5 L 17.5 22 Z" fill="#d99a5e" />
            {/* Shaded burnt-sienna right slopes */}
            <Path data="M 7.5 18 L 12 19.5 L 10.5 24.5 L 9 23.2 Z" fill="#a86228" />
            <Path data="M 18.5 13.5 L 24 16.5 L 22 23.5 L 17.5 22 Z" fill="#9a4e1c" />
            <Path data="M 24 16.5 L 30.5 21.5 L 21.5 25 L 22 23.5 Z" fill="#b86b32" />
            {/* Subtle ridge contour highlight */}
            <Line
              points={[1.5, 23.5, 11, 26, 21.5, 25, 30.5, 21.5]}
              stroke="#6b3a12"
              strokeWidth={1.1}
              lineJoin="round"
            />
          </Group>
        )}

        {kind === 'watercourse' && (
          <Group>
            <Rect x={1} y={10.5} width={30} height={11} cornerRadius={2} fill="#8c6239" />
            <Rect x={1} y={12.6} width={30} height={6.8} fill="#67e8f9" />
            <Line points={[2, 14.4, 30, 14.4]} stroke="#0e7490" strokeWidth={0.8} dash={[3, 4]} opacity={0.6} />
            <Line points={[2, 17.8, 30, 17.8]} stroke="#0e7490" strokeWidth={0.8} dash={[3, 4]} opacity={0.6} />
            <Line points={[2.5, 16, 29.5, 16]} stroke="#ecfeff" strokeWidth={1.2} dash={[5, 6]} lineCap="round" />
          </Group>
        )}

        {kind === 'pond' && (
          <Group>
            {/* Outer green grassy rim */}
            <Path
              data="M 2 16.5 C 2 11.5 8 9.2 15.5 9.2 C 21.5 9.2 26.5 11.2 29.8 14.2 C 31.2 15.8 30.2 18.8 26.8 20.5 C 22 22.8 12.5 23.8 6.5 21.2 C 3.2 19.8 2 18.5 2 16.5 Z"
              fill="#16a34a"
              stroke="#15803d"
              strokeWidth={1.1}
            />
            {/* Inner turquoise/sky-blue water body */}
            <Path
              data="M 5.8 16.2 C 6 13 10.5 11.5 16 11.6 C 21 11.7 25 13.2 26.5 15.5 C 27.2 16.8 25.5 18.8 22.8 19.6 C 18.5 20.9 11.8 21.2 8.2 19.4 C 6.4 18.5 5.6 17.5 5.8 16.2 Z"
              fill="#38bdf8"
              stroke="#0f766e"
              strokeWidth={0.8}
            />
            {/* Soft lighter ripple highlight */}
            <Path
              data="M 8.5 15.5 C 10.5 13.8 16.5 13.6 21 14.8 C 23 15.3 23.5 16.8 21.5 17.5 C 17.5 18.8 11.5 18.5 9 17.1 C 8.2 16.7 8 15.9 8.5 15.5 Z"
              fill="#bae6fd"
              opacity={0.75}
            />
          </Group>
        )}

        {kind === 'market' && (
          <Group>
            {/* Outer building silhouette */}
            <Rect x={2} y={9.5} width={28} height={15.5} fill="#e5d9c5" stroke="#6b5b47" strokeWidth={1.1} />
            {/* Flat fascia roof */}
            <Rect x={1.5} y={8} width={29} height={2.5} fill="#c4b293" stroke="#6b5b47" strokeWidth={0.9} />
            {/* Dark signboard band */}
            <Rect x={2.5} y={10.5} width={27} height={4.2} fill="#6b5d47" />
            <Line points={[4.5, 12.6, 10.5, 12.6]} stroke="#d6c3a5" strokeWidth={0.9} />
            <Line points={[13, 12.6, 19, 12.6]} stroke="#d6c3a5" strokeWidth={0.9} />
            <Line points={[21.5, 12.6, 27.5, 12.6]} stroke="#d6c3a5" strokeWidth={0.9} />
            {/* 3 shop shutter bays */}
            <Rect x={3.8} y={16.5} width={7} height={8.5} fill="#f5f0e6" stroke="#6b5b47" strokeWidth={0.9} />
            <Rect x={12.5} y={16.5} width={7} height={8.5} fill="#f5f0e6" stroke="#6b5b47" strokeWidth={0.9} />
            <Rect x={21.2} y={16.5} width={7} height={8.5} fill="#f5f0e6" stroke="#6b5b47" strokeWidth={0.9} />
            {/* Subtle dashed shutter lines */}
            <Line points={[4.6, 19, 10, 19]} stroke="#a89882" strokeWidth={0.7} dash={[1.4, 1]} />
            <Line points={[4.6, 21.8, 10, 21.8]} stroke="#a89882" strokeWidth={0.7} dash={[1.4, 1]} />
            <Line points={[13.3, 19, 18.7, 19]} stroke="#a89882" strokeWidth={0.7} dash={[1.4, 1]} />
            <Line points={[13.3, 21.8, 18.7, 21.8]} stroke="#a89882" strokeWidth={0.7} dash={[1.4, 1]} />
            <Line points={[22, 19, 27.4, 19]} stroke="#a89882" strokeWidth={0.7} dash={[1.4, 1]} />
            <Line points={[22, 21.8, 27.4, 21.8]} stroke="#a89882" strokeWidth={0.7} dash={[1.4, 1]} />
          </Group>
        )}

        {kind === 'petrol_pump' && (
          <Group>
            {/* Sky-blue dispenser body */}
            <Rect x={6.5} y={4.5} width={13.5} height={22.5} cornerRadius={1.2} fill="#93c5fd" stroke="#1e3a8a" strokeWidth={1.1} />
            {/* White meter display window */}
            <Rect x={8.5} y={6.5} width={9.5} height={5.2} fill="#f8fafc" stroke="#1e3a8a" strokeWidth={0.9} />
            {/* Subtle dispenser panel divider */}
            <Line points={[7.5, 13.8, 19, 13.8]} stroke="#2563eb" strokeWidth={0.8} />
            {/* Bottom plinth */}
            <Rect x={5.5} y={26.2} width={15.5} height={2.2} fill="#60a5fa" stroke="#1e3a8a" strokeWidth={0.9} />
            {/* Curved hose & nozzle on right */}
            <Path
              data="M 20 10.5 C 23.2 10.5 23.5 14 24.4 20.5 L 25.2 26"
              stroke="#334155"
              strokeWidth={1.4}
              lineCap="round"
            />
            <Path
              data="M 23.8 25.2 L 26.2 25.2 L 26.8 28 L 24.6 28 Z"
              fill="#64748b"
              stroke="#1e293b"
              strokeWidth={0.8}
              lineJoin="round"
            />
          </Group>
        )}

        {kind === 'tree_2' && (
          <Group>
            {/* Slender dark-brown trunk */}
            <Path data="M 14.5 29 L 15 19 L 17 19 L 17.8 29 Z" fill="#5c4033" />
            {/* Lush multi-lobe bright green canopy */}
            <Path
              data="M 16 3.5 C 19.5 3.5 21.8 5.2 22.4 7.8 C 25.2 8.2 26.8 10.8 26.2 13.8 C 27.2 16 26.2 19 23.6 20 C 21.8 21.4 19 21 17.5 19.8 C 16 20.8 13.5 20.8 12 19.6 C 9.2 20.6 6.8 19 6.2 16.5 C 5.2 14.2 6 11.4 8 10 C 7.8 7 10 4.8 12.8 4.8 C 13.6 3.9 14.8 3.5 16 3.5 Z"
              fill="#16a34a"
              stroke="#15803d"
              strokeWidth={0.9}
              lineJoin="round"
            />
            {/* Upper highlight puff */}
            <Circle x={13.5} y={10.5} radius={3.6} fill="#22c55e" opacity={0.85} />
            <Circle x={19} y={11.5} radius={3.2} fill="#22c55e" opacity={0.65} />
          </Group>
        )}

        {kind === 'flower' && (
          <Group>
            {/* Straight stem */}
            <Line points={[16, 12.5, 16, 28.5]} stroke="#166534" strokeWidth={1.8} lineCap="round" />
            {/* Tilted green leaf */}
            <Path
              data="M 16 24.5 C 18.5 20.5 22.5 19 23.5 19.8 C 23.8 21.8 20.2 25.8 16 25.8 Z"
              fill="#22c55e"
              stroke="#166534"
              strokeWidth={0.9}
            />
            {/* Red 5-petal flower head */}
            <Circle x={16} y={6.2} radius={3.4} fill="#ef4444" stroke="#b91c1c" strokeWidth={0.6} />
            <Circle x={20.2} y={9.3} radius={3.4} fill="#ef4444" stroke="#b91c1c" strokeWidth={0.6} />
            <Circle x={18.6} y={14.2} radius={3.4} fill="#ef4444" stroke="#b91c1c" strokeWidth={0.6} />
            <Circle x={13.4} y={14.2} radius={3.4} fill="#ef4444" stroke="#b91c1c" strokeWidth={0.6} />
            <Circle x={11.8} y={9.3} radius={3.4} fill="#ef4444" stroke="#b91c1c" strokeWidth={0.6} />
            {/* Bright yellow center */}
            <Circle x={16} y={10.8} radius={2} fill="#fde047" stroke="#ca8a04" strokeWidth={0.5} />
          </Group>
        )}

        {kind === 'railway' && (
          <Group>
            {/* Two gently curved horizontal rails */}
            <Path data="M 1.5 13 C 10 10.5 22 10.5 30.5 13" stroke="#111827" strokeWidth={1.6} lineCap="round" />
            <Path data="M 1.5 21 C 10 18.5 22 18.5 30.5 21" stroke="#111827" strokeWidth={1.6} lineCap="round" />
            {/* Perpendicular sleeper ties */}
            <Line points={[4.2, 8.8, 5.4, 24.5]} stroke="#111827" strokeWidth={1.4} lineCap="round" />
            <Line points={[9.8, 7.6, 10.5, 23.2]} stroke="#111827" strokeWidth={1.4} lineCap="round" />
            <Line points={[15.5, 7.2, 15.8, 22.8]} stroke="#111827" strokeWidth={1.4} lineCap="round" />
            <Line points={[21.2, 7.5, 21.1, 23.2]} stroke="#111827" strokeWidth={1.4} lineCap="round" />
            <Line points={[26.8, 8.5, 26.1, 24.5]} stroke="#111827" strokeWidth={1.4} lineCap="round" />
          </Group>
        )}

        {kind === 'tower' && (
          <Group>
            {/* Main tapered lattice legs */}
            <Line points={[11, 29, 14.4, 3.5]} stroke="#475569" strokeWidth={1.1} />
            <Line points={[21, 29, 17.6, 3.5]} stroke="#475569" strokeWidth={1.1} />
            {/* Horizontal rungs */}
            <Line points={[14.4, 3.5, 17.6, 3.5]} stroke="#475569" strokeWidth={0.9} />
            <Line points={[13.8, 7.8, 18.2, 7.8]} stroke="#475569" strokeWidth={0.8} />
            <Line points={[13.3, 12.1, 18.7, 12.1]} stroke="#475569" strokeWidth={0.8} />
            <Line points={[12.7, 16.4, 19.3, 16.4]} stroke="#475569" strokeWidth={0.8} />
            <Line points={[12.1, 20.8, 19.9, 20.8]} stroke="#475569" strokeWidth={0.8} />
            <Line points={[11.6, 25, 20.4, 25]} stroke="#475569" strokeWidth={0.8} />
            <Line points={[11, 29, 21, 29]} stroke="#475569" strokeWidth={1} />
            {/* X-bracing diagonals */}
            <Line points={[14.4, 3.5, 18.2, 7.8]} stroke="#64748b" strokeWidth={0.65} />
            <Line points={[17.6, 3.5, 13.8, 7.8]} stroke="#64748b" strokeWidth={0.65} />
            <Line points={[13.8, 7.8, 18.7, 12.1]} stroke="#64748b" strokeWidth={0.65} />
            <Line points={[18.2, 7.8, 13.3, 12.1]} stroke="#64748b" strokeWidth={0.65} />
            <Line points={[13.3, 12.1, 19.3, 16.4]} stroke="#64748b" strokeWidth={0.65} />
            <Line points={[18.7, 12.1, 12.7, 16.4]} stroke="#64748b" strokeWidth={0.65} />
            <Line points={[12.7, 16.4, 19.9, 20.8]} stroke="#64748b" strokeWidth={0.65} />
            <Line points={[19.3, 16.4, 12.1, 20.8]} stroke="#64748b" strokeWidth={0.65} />
            <Line points={[12.1, 20.8, 20.4, 25]} stroke="#64748b" strokeWidth={0.65} />
            <Line points={[19.9, 20.8, 11.6, 25]} stroke="#64748b" strokeWidth={0.65} />
            <Line points={[11.6, 25, 21, 29]} stroke="#64748b" strokeWidth={0.65} />
            <Line points={[20.4, 25, 11, 29]} stroke="#64748b" strokeWidth={0.65} />
          </Group>
        )}

        {kind === 'hotel' && (
          <Group>
            {/* Dark royal-blue rounded square badge */}
            <Rect x={3} y={3} width={26} height={26} cornerRadius={4} fill="#1e40af" />
            {/* Teacup body */}
            <Path
              data="M 9.2 11 L 20.4 11 L 20.4 17.5 C 20.4 20.2 18.2 21.8 14.8 21.8 C 11.4 21.8 9.2 20.2 9.2 17.5 Z"
              fill="#ffffff"
            />
            {/* Cup handle */}
            <Path
              data="M 20.2 12.6 L 22.8 12.6 C 24 12.6 24.4 13.4 24.4 14.8 C 24.4 16.2 24 17.1 22.8 17.1 L 20.2 17.1"
              stroke="#ffffff"
              strokeWidth={1.7}
              lineCap="round"
              lineJoin="round"
            />
            {/* Saucer */}
            <Rect x={6.8} y={22.8} width={18.4} height={2.2} cornerRadius={1.1} fill="#ffffff" />
          </Group>
        )}

        {kind === 'transit_point' && (() => {
          const teamText = (label && label.trim()) || 'T';
          const len = teamText.length;
          const fontSize =
            len <= 1 ? 15.5 : len === 2 ? 12.5 : len === 3 ? 10 : len === 4 ? 8.4 : 7.2;
          return (
            <Group>
              <Circle x={16} y={16} radius={13.5} fill="#ffffff" stroke="#14b8a6" strokeWidth={2.4} />
              <Text
                x={2}
                y={2}
                width={28}
                height={28}
                text={teamText}
                fontSize={fontSize}
                fontStyle="bold"
                fontFamily="DM Sans, sans-serif"
                fill="#1d4ed8"
                align="center"
                verticalAlign="middle"
              />
            </Group>
          );
        })()}

        {kind === 'aic_point' && (() => {
          const aicText = (label && label.trim()) || 'AIC';
          const len = aicText.length;
          const fontSize =
            len <= 3 ? 10.5 : len <= 5 ? 8.6 : len === 6 ? 7.4 : 6.4;
          return (
            <Group>
              <Rect
                x={1.5}
                y={5}
                width={29}
                height={22}
                cornerRadius={11}
                fill="#ea580c"
                stroke="#9a3412"
                strokeWidth={1.8}
              />
              <Text
                x={2.5}
                y={5.5}
                width={27}
                height={21}
                text={aicText}
                fontSize={fontSize}
                fontStyle="bold"
                fontFamily="DM Sans, sans-serif"
                fill="#ffffff"
                align="center"
                verticalAlign="middle"
              />
            </Group>
          );
        })()}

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

export const CompassGraphic: React.FC<{ size?: number; direction?: MapDirection }> = React.memo(
  ({ size = 112, direction = 'N' }) => {
    const s = size / 112;
    const o = getCompassOrientation(direction);
    return (
      <Group scaleX={s} scaleY={s}>
        {/* Upright cardinal labels rotated to match selected map direction */}
        <Text x={-16} y={-58} width={32} text={o.top} fontSize={16} fontStyle="bold" fill={o.top === 'N' ? '#dc1e1e' : '#111827'} align="center" fontFamily="DM Sans, sans-serif" />
        <Text x={-16} y={42} width={32} text={o.bottom} fontSize={16} fontStyle="bold" fill={o.bottom === 'N' ? '#dc1e1e' : '#111827'} align="center" fontFamily="DM Sans, sans-serif" />
        <Text x={41} y={-8} width={22} text={o.right} fontSize={16} fontStyle="bold" fill={o.right === 'N' ? '#dc1e1e' : '#111827'} align="center" fontFamily="DM Sans, sans-serif" />
        <Text x={-64} y={-8} width={22} text={o.left} fontSize={16} fontStyle="bold" fill={o.left === 'N' ? '#dc1e1e' : '#111827'} align="center" fontFamily="DM Sans, sans-serif" />

        {/* Horizontal and vertical directional shafts with arrowheads */}
        <Line points={[0, -34, 0, 34]} stroke="#111827" strokeWidth={1.6} />
        <Line points={[-34, 0, 34, 0]} stroke="#111827" strokeWidth={1.6} />
        <Path data="M 0 -38 L -3.5 -30 L 3.5 -30 Z" fill={o.top === 'N' ? '#dc1e1e' : '#111827'} />
        <Path data="M 0 38 L -3.5 30 L 3.5 30 Z" fill={o.bottom === 'N' ? '#dc1e1e' : '#111827'} />
        <Path data="M 38 0 L 30 -3.5 L 30 3.5 Z" fill={o.right === 'N' ? '#dc1e1e' : '#111827'} />
        <Path data="M -38 0 L -30 -3.5 L -30 3.5 Z" fill={o.left === 'N' ? '#dc1e1e' : '#111827'} />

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
        <Group rotation={o.northAngle} listening={false}>
          <Path data="M 0 -13 L 3.6 -3.6 L 0 0 Z" fill="#dc1e1e" opacity={0.65} />
          <Path data="M 0 -13 L -3.6 -3.6 L 0 0 Z" fill="#111827" opacity={0.25} />
        </Group>
      </Group>
    );
  }
);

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

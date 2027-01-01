import React from 'react';
import { Circle, Group, Line, Path, Rect, Text } from 'react-konva';
import {
  LINE_PRESETS,
  PAGE_MARGIN,
  TEMPLATE_COLORS,
  getPageLayout,
  getPageLegendItems,
} from '../../constants/template';
import {
  ActiveTemplateEdit,
  LegendItem,
  MapDirection,
  PageOrientation,
  TemplateFields,
  TemplateOffsets,
} from '../../types/map';
import { CompassGraphic, KonvaSymbolGraphic } from './KonvaSymbolNode';

interface MasterTemplateLayerProps {
  fields: TemplateFields;
  autoHouseCount: number;
  autoSchMCount: number;
  orientation?: PageOrientation;
  offsets?: Partial<TemplateOffsets>;
  legendItems?: LegendItem[];
  unlocked: boolean;
  onEditField: (edit: ActiveTemplateEdit) => void;
  onEditLegendItem?: (slotIndex: number) => void;
  onOffsetChange: (key: keyof TemplateOffsets, x: number, y: number) => void;
  isExporting?: boolean;
}

export const MasterTemplateLayer: React.FC<MasterTemplateLayerProps> = React.memo(
  ({
    fields,
    autoHouseCount,
    autoSchMCount,
    orientation = 'landscape',
    offsets,
    legendItems,
    unlocked,
    onEditField,
    onEditLegendItem,
    onOffsetChange,
    isExporting = false,
  }) => {
    const layout = getPageLayout(orientation);
    const isPortrait = layout.isPortrait;
    const infoPos = offsets?.infoPanel || layout.defaultOffsets.infoPanel;
    const compassPos = offsets?.compass || layout.defaultOffsets.compass;
    const legendPos = offsets?.legend || layout.defaultOffsets.legend;
    const headerPos = offsets?.header || layout.defaultOffsets.header;
    const activeLegendItems = getPageLegendItems(legendItems);

    const displayedHouses =
      fields.housesOverride.trim() !== ''
        ? fields.housesOverride
        : String(autoHouseCount);
    const displayedSchM =
      fields.schM.trim() !== ''
        ? fields.schM
        : String(autoSchMCount);

    const cleanAicNo = (fields.aicNo || '').trim().replace(/^[-:\s]+/, '');
    const aicPrefix = cleanAicNo ? `AIC-${cleanAicNo}` : 'AIC';
    const aicNameX = cleanAicNo
      ? Math.min(92, 8 + 27 + cleanAicNo.length * 7.8 + 6)
      : 42;

    const rowData: Array<{
      key: keyof TemplateFields;
      label: string;
      value: string;
      placeholder?: string;
    }> = [
      { key: 'uc', label: 'U.C', value: fields.uc, placeholder: 'Union Council' },
      { key: 'aic', label: aicPrefix, value: fields.aic, placeholder: '' },
      { key: 'teamNo', label: 'Team No:', value: fields.teamNo, placeholder: '' },
      { key: 'dayNo', label: 'Day No:', value: fields.dayNo, placeholder: '' },
      {
        key: 'housesOverride',
        label: 'Houses #:',
        value: displayedHouses,
        placeholder: '',
      },
      { key: 'schM', label: 'Sch:/M #:', value: displayedSchM, placeholder: '' },
    ];

    const triggerEdit = (
      field: keyof TemplateFields,
      label: string,
      x: number,
      y: number,
      w: number,
      h: number
    ) => {
      if (isExporting) return;
      onEditField({ field, label, rect: { x, y, w, h } });
    };

    const rowHeight = isPortrait ? 31 : 26;
    const infoTitleY = isPortrait ? 34 : 30;
    const infoStartY = isPortrait ? 38 : 32;
    const legendRowHeight = isPortrait ? 24.4 : 23.8;
    const legendTopPad = isPortrait ? 18 : 19;
    const legendColWidth = isPortrait ? layout.legendSize.width / 2 : layout.legendSize.width;
    const compassHalf = Math.round(layout.compassSize * 0.6);

    return (
      <Group name="master-template">
        {/* Crisp white A4 sheet */}
        <Rect
          x={0}
          y={0}
          width={layout.width}
          height={layout.height}
          fill="#ffffff"
          listening={false}
        />

        {/* Thin purple/pink outer border */}
        <Rect
          x={PAGE_MARGIN}
          y={PAGE_MARGIN}
          width={layout.width - PAGE_MARGIN * 2}
          height={layout.height - PAGE_MARGIN * 2}
          stroke={TEMPLATE_COLORS.outerBorder}
          strokeWidth={2}
          fill="transparent"
          listening={false}
        />

        {/* ============ A. INFORMATION PANEL ============ */}
        <Group
          x={infoPos.x}
          y={infoPos.y}
          draggable={unlocked && !isExporting}
          onDragEnd={(e) => onOffsetChange('infoPanel', e.target.x(), e.target.y())}
        >
          <Rect
            x={0}
            y={0}
            width={layout.infoSize.width}
            height={layout.infoSize.height}
            fill="#ffffff"
            stroke={unlocked ? '#ea7a1f' : TEMPLATE_COLORS.panelBorder}
            strokeWidth={unlocked ? 2.2 : 1.8}
            dash={unlocked ? [5, 3] : []}
          />

          {/* Title */}
          <Text
            x={4}
            y={isPortrait ? 8 : 6}
            width={layout.infoSize.width - 8}
            height={22}
            text="Polio Team Route Map"
            fontSize={isPortrait ? 14 : 13.5}
            fontStyle="bold"
            fontFamily="DM Sans, sans-serif"
            fill={TEMPLATE_COLORS.titleBlue}
            align="center"
            verticalAlign="middle"
            listening={false}
          />

          <Line
            points={[0, infoTitleY, layout.infoSize.width, infoTitleY]}
            stroke={TEMPLATE_COLORS.panelBorder}
            strokeWidth={0.8}
            opacity={0.3}
            listening={false}
          />

          {/* Editable field rows */}
          {rowData.map((row, idx) => {
            const ry = infoStartY + idx * rowHeight;
            const isUc = row.key === 'uc';
            return (
              <Group
                key={row.key}
                onClick={(e) => {
                  e.cancelBubble = true;
                  triggerEdit(
                    row.key,
                    row.label,
                    infoPos.x + 6,
                    infoPos.y + ry,
                    layout.infoSize.width - 12,
                    rowHeight
                  );
                }}
                onTap={(e) => {
                  e.cancelBubble = true;
                  triggerEdit(
                    row.key,
                    row.label,
                    infoPos.x + 6,
                    infoPos.y + ry,
                    layout.infoSize.width - 12,
                    rowHeight
                  );
                }}
              >
                {/* Invisible hit box for easy tap/click */}
                <Rect
                  x={2}
                  y={ry}
                  width={layout.infoSize.width - 4}
                  height={rowHeight}
                  fill="rgba(255,255,255,0.01)"
                />
                {!isUc ? (
                  <>
                    <Text
                      x={8}
                      y={ry}
                      width={row.key === 'aic' ? aicNameX - 10 : 74}
                      height={rowHeight}
                      text={row.label}
                      fontSize={12.5}
                      fontFamily="DM Sans, sans-serif"
                      fontStyle="normal"
                      fill="#111827"
                      verticalAlign="middle"
                      listening={false}
                    />
                    <Text
                      x={row.key === 'aic' ? aicNameX : 78}
                      y={ry}
                      width={
                        row.key === 'aic'
                          ? layout.infoSize.width - aicNameX - 6
                          : layout.infoSize.width - 84
                      }
                      height={rowHeight}
                      text={row.value}
                      fontSize={12.5}
                      fontStyle="bold"
                      fontFamily={
                        row.key === 'housesOverride' || row.key === 'schM'
                          ? 'IBM Plex Mono, monospace'
                          : 'DM Sans, Noto Sans Arabic, sans-serif'
                      }
                      fill={TEMPLATE_COLORS.titleBlue}
                      verticalAlign="middle"
                      ellipsis
                      wrap="none"
                      listening={false}
                    />
                  </>
                ) : (
                  <Text
                    x={8}
                    y={ry}
                    width={layout.infoSize.width - 14}
                    height={rowHeight}
                    text={row.value ? `U.C ${row.value}` : 'U.C:'}
                    fontSize={14.5}
                    fontStyle="bold"
                    fontFamily="DM Sans, Noto Sans Arabic, sans-serif"
                    fill={row.value ? TEMPLATE_COLORS.titleBlue : '#475569'}
                    verticalAlign="middle"
                    ellipsis
                    wrap="none"
                    listening={false}
                  />
                )}
              </Group>
            );
          })}
        </Group>

        {/* ============ B. COMPASS ============ */}
        <Group
          x={compassPos.x}
          y={compassPos.y}
          draggable={unlocked && !isExporting}
          onDragEnd={(e) => onOffsetChange('compass', e.target.x(), e.target.y())}
        >
          {unlocked && (
            <Rect
              x={-compassHalf}
              y={-compassHalf + 4}
              width={compassHalf * 2}
              height={compassHalf * 2 - 8}
              stroke="#ea7a1f"
              strokeWidth={1.6}
              dash={[5, 3]}
              fill="rgba(234,122,31,0.04)"
            />
          )}
          <CompassGraphic size={layout.compassSize} direction={fields.direction || 'N'} />
        </Group>

        {/* ============ C. PERMANENT LEGEND (18 Items) ============ */}
        <Group
          x={legendPos.x}
          y={legendPos.y}
          draggable={unlocked && !isExporting}
          dragDistance={10}
          onDragEnd={(e) => onOffsetChange('legend', e.target.x(), e.target.y())}
        >
          <Rect
            x={0}
            y={0}
            width={layout.legendSize.width}
            height={layout.legendSize.height}
            fill="#ffffff"
            stroke={unlocked ? '#ea7a1f' : TEMPLATE_COLORS.panelBorder}
            strokeWidth={unlocked ? 2.2 : 1.8}
            dash={unlocked ? [5, 3] : []}
            listening={false}
          />

          {isPortrait && (
            <Line
              points={[legendColWidth, 8, legendColWidth, layout.legendSize.height - 8]}
              stroke={TEMPLATE_COLORS.panelBorder}
              strokeWidth={0.8}
              opacity={0.22}
              listening={false}
            />
          )}

          {activeLegendItems.map((item, idx) => {
            const col = isPortrait ? (idx < 9 ? 0 : 1) : 0;
            const rowIdx = isPortrait ? idx % 9 : idx;
            const colX = col * legendColWidth;
            const cy = legendTopPad + rowIdx * legendRowHeight;
            const rowInteractive = unlocked && !isExporting;
            return (
              <Group
                key={`${idx}-${item.id}`}
                x={colX}
                listening={rowInteractive}
                onClick={(e) => {
                  if (!rowInteractive) return;
                  e.cancelBubble = true;
                  onEditLegendItem?.(idx);
                }}
                onTap={(e) => {
                  if (!rowInteractive) return;
                  e.cancelBubble = true;
                  onEditLegendItem?.(idx);
                }}
                onMouseEnter={(e) => {
                  if (!rowInteractive) return;
                  const stage = e.target.getStage();
                  if (stage) stage.container().style.cursor = 'pointer';
                }}
                onMouseLeave={(e) => {
                  if (!rowInteractive) return;
                  const stage = e.target.getStage();
                  if (stage) stage.container().style.cursor = '';
                }}
              >
                {rowInteractive && (
                  <>
                    <Rect
                      x={2}
                      y={cy - legendRowHeight / 2}
                      width={legendColWidth - 4}
                      height={legendRowHeight}
                      fill="rgba(255,255,255,0.01)"
                    />
                    {rowIdx > 0 && (
                      <Line
                        points={[4, cy - legendRowHeight / 2, legendColWidth - 4, cy - legendRowHeight / 2]}
                        stroke="#fdba74"
                        strokeWidth={0.7}
                        dash={[3, 3]}
                        listening={false}
                      />
                    )}
                  </>
                )}

                {item.kind === 'line' && item.lineKind && (() => {
                  if (item.lineKind === 'road') {
                    return (
                      <Group listening={false}>
                        <Rect x={10} y={cy - 5.5} width={46} height={11} fill="#4f6372" />
                        <Line points={[10, cy - 4, 56, cy - 4]} stroke="#f8fafc" strokeWidth={0.9} />
                        <Line points={[10, cy + 4, 56, cy + 4]} stroke="#f8fafc" strokeWidth={0.9} />
                        <Line points={[11, cy, 55, cy]} stroke="#f8fafc" strokeWidth={1.2} dash={[6, 5]} />
                      </Group>
                    );
                  }
                  if (item.lineKind === 'street') {
                    return (
                      <Group listening={false}>
                        <Line points={[10, cy, 56, cy]} stroke="#ea580c" strokeWidth={8} lineCap="round" />
                        <Line points={[10, cy, 56, cy]} stroke="#fde047" strokeWidth={5.6} lineCap="round" />
                      </Group>
                    );
                  }
                  if (item.lineKind === 'watercourse') {
                    return (
                      <Group listening={false}>
                        <Rect x={10} y={cy - 5} width={46} height={10} cornerRadius={2} fill="#8c6239" />
                        <Rect x={10} y={cy - 3} width={46} height={6} fill="#67e8f9" />
                        <Line points={[11, cy, 55, cy]} stroke="#ecfeff" strokeWidth={1.1} dash={[5, 5]} lineCap="round" />
                      </Group>
                    );
                  }
                  if (item.lineKind === 'canal') {
                    return (
                      <Group listening={false}>
                        <Rect x={10} y={cy - 5} width={46} height={10} cornerRadius={4} fill="#1d4ed8" />
                        <Rect x={11} y={cy - 3} width={44} height={6} cornerRadius={3} fill="#93c5fd" />
                        <Line points={[13, cy, 53, cy]} stroke="#eff6ff" strokeWidth={1.1} dash={[7, 6]} lineCap="round" />
                      </Group>
                    );
                  }
                  if (item.lineKind === 'railway') {
                    return (
                      <Group listening={false}>
                        {[14, 21, 28, 35, 42, 49].map((tx) => (
                          <Line
                            key={tx}
                            points={[tx, cy - 5.5, tx, cy + 5.5]}
                            stroke="#111827"
                            strokeWidth={1.3}
                            lineCap="round"
                          />
                        ))}
                        <Line points={[10, cy - 3, 56, cy - 3]} stroke="#111827" strokeWidth={1.5} lineCap="round" />
                        <Line points={[10, cy + 3, 56, cy + 3]} stroke="#111827" strokeWidth={1.5} lineCap="round" />
                      </Group>
                    );
                  }
                  if (item.lineKind === 'double_arrow') {
                    const p = LINE_PRESETS.double_arrow;
                    return (
                      <Group listening={false}>
                        <Line points={[13, cy - 3.2, 49, cy - 3.2]} stroke={p.stroke} strokeWidth={2.2} lineCap="round" />
                        <Path data={`M 47.5 ${cy - 5.6} L 53.5 ${cy - 3.2} L 47.5 ${cy - 0.8} Z`} fill={p.stroke} />
                        <Line points={[17, cy + 3.2, 53, cy + 3.2]} stroke={p.stroke} strokeWidth={2.2} lineCap="round" />
                        <Path data={`M 18.5 ${cy + 0.8} L 12.5 ${cy + 3.2} L 18.5 ${cy + 5.6} Z`} fill={p.stroke} />
                      </Group>
                    );
                  }
                  const preset = LINE_PRESETS[item.lineKind];
                  const legendStrokeW = item.lineKind === 'uc_boundary' ? 4 : Math.min(7, preset.strokeWidth);
                  return (
                    <Group listening={false}>
                      <Line
                        points={[10, cy, preset.arrowEnd ? 49 : 56, cy]}
                        stroke={preset.stroke}
                        strokeWidth={legendStrokeW}
                        lineCap="round"
                        dash={preset.dash}
                      />
                      {preset.arrowEnd && (
                        <Path
                          data={`M 47 ${cy - 4} L 56 ${cy} L 47 ${cy + 4} Z`}
                          fill={preset.stroke}
                        />
                      )}
                    </Group>
                  );
                })()}

                {item.kind === 'symbol' && item.symbolKind && (
                  <Group x={32} y={cy} listening={false}>
                    <KonvaSymbolGraphic kind={item.symbolKind} size={22} />
                  </Group>
                )}

                <Text
                  x={64}
                  y={cy - 10}
                  width={legendColWidth - 68}
                  height={20}
                  text={item.label}
                  fontSize={11.5}
                  fontStyle="bold"
                  fontFamily="DM Sans, sans-serif"
                  fill="#111827"
                  verticalAlign="middle"
                  wrap="none"
                  ellipsis
                  listening={false}
                />
              </Group>
            );
          })}
        </Group>

        {/* ============ D. TOP HEADER STRIP ============ */}
        <Group
          x={headerPos.x}
          y={headerPos.y}
          draggable={unlocked && !isExporting}
          onDragEnd={(e) => onOffsetChange('header', e.target.x(), e.target.y())}
        >
          {unlocked && (
            <Rect
              x={0}
              y={0}
              width={layout.headerSize.width}
              height={layout.headerSize.height}
              stroke="#ea7a1f"
              strokeWidth={1.6}
              dash={[5, 3]}
              fill="rgba(234,122,31,0.04)"
            />
          )}

          {isPortrait ? (
            <>
              {/* Compact 812px Portrait Header Strip */}
              <Group
                onClick={(e) => {
                  e.cancelBubble = true;
                  triggerEdit('villageName', 'Village Name', headerPos.x + 50, headerPos.y + 4, 122, 32);
                }}
                onTap={(e) => {
                  e.cancelBubble = true;
                  triggerEdit('villageName', 'Village Name', headerPos.x + 50, headerPos.y + 4, 122, 32);
                }}
              >
                <Rect x={0} y={2} width={174} height={36} fill="rgba(255,255,255,0.01)" />
                <Text
                  x={2}
                  y={4}
                  height={32}
                  text="Village"
                  fontSize={12}
                  fontStyle="bold"
                  fontFamily="DM Sans, sans-serif"
                  fill="#111827"
                  verticalAlign="middle"
                  listening={false}
                />
                <Text
                  x={48}
                  y={4}
                  width={124}
                  height={32}
                  text={fields.villageName}
                  fontSize={12}
                  fontStyle="bold"
                  fontFamily="DM Sans, Noto Naskh Arabic, Noto Sans Arabic, Tahoma, Arial, sans-serif"
                  fill={TEMPLATE_COLORS.titleBlue}
                  verticalAlign="middle"
                  ellipsis
                  wrap="none"
                  listening={false}
                />
                {!fields.villageName && !isExporting && (
                  <Line points={[48, 29, 170, 29]} stroke="#cbd5e1" strokeWidth={1} dash={[3, 3]} listening={false} />
                )}
              </Group>

              <Group
                x={178}
                y={0}
                onClick={(e) => {
                  e.cancelBubble = true;
                  triggerEdit('firstHouseLabel', '1st House', headerPos.x + 261, headerPos.y + 5, 96, 30);
                }}
                onTap={(e) => {
                  e.cancelBubble = true;
                  triggerEdit('firstHouseLabel', '1st House', headerPos.x + 261, headerPos.y + 5, 96, 30);
                }}
              >
                <Text x={0} y={4} height={32} text="1st House" fontSize={11.5} fontStyle="bold" fontFamily="DM Sans, sans-serif" fill="#111827" verticalAlign="middle" listening={false} />
                <Group x={68} y={20}>
                  <KonvaSymbolGraphic kind="start_house" size={22} />
                </Group>
                <Path data="M 83 7 L 180 7 L 194 20 L 180 33 L 83 33 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth={1} />
                <Text x={88} y={8} width={91} height={24} text={fields.firstHouseLabel} fontSize={11} fontStyle="bold" fontFamily="DM Sans, Noto Sans Arabic, sans-serif" fill="#1129c6" verticalAlign="middle" ellipsis wrap="none" listening={false} />
              </Group>

              <Group
                x={378}
                y={0}
                onClick={(e) => {
                  e.cancelBubble = true;
                  triggerEdit('endHouseLabel', 'End House', headerPos.x + 465, headerPos.y + 5, 105, 30);
                }}
                onTap={(e) => {
                  e.cancelBubble = true;
                  triggerEdit('endHouseLabel', 'End House', headerPos.x + 465, headerPos.y + 5, 105, 30);
                }}
              >
                <Text x={0} y={4} height={32} text="End House" fontSize={11.5} fontStyle="bold" fontFamily="DM Sans, sans-serif" fill="#111827" verticalAlign="middle" listening={false} />
                <Group x={72} y={20}>
                  <KonvaSymbolGraphic kind="end_house" size={22} />
                </Group>
                <Rect x={87} y={7} width={105} height={26} fill="#ffffff" stroke="#e2e8f0" strokeWidth={1} />
                <Text x={92} y={8} width={95} height={24} text={fields.endHouseLabel} fontSize={11} fontStyle="bold" fontFamily="DM Sans, Noto Sans Arabic, sans-serif" fill="#dc1e1e" verticalAlign="middle" ellipsis wrap="none" listening={false} />
              </Group>

              <Group
                x={576}
                y={0}
                onClick={(e) => {
                  e.cancelBubble = true;
                  triggerEdit('cvsLabel', 'CVS (Household Name)', headerPos.x + 634, headerPos.y + 5, 132, 30);
                }}
                onTap={(e) => {
                  e.cancelBubble = true;
                  triggerEdit('cvsLabel', 'CVS (Household Name)', headerPos.x + 634, headerPos.y + 5, 132, 30);
                }}
              >
                <Text x={0} y={4} height={32} text="CVS" fontSize={11.5} fontStyle="bold" fontFamily="DM Sans, sans-serif" fill="#111827" verticalAlign="middle" listening={false} />
                <Group x={42} y={20} listening={false}>
                  <KonvaSymbolGraphic kind="cvs" size={24} />
                </Group>
                <Rect x={58} y={7} width={132} height={26} fill="#ffffff" stroke="#e2e8f0" strokeWidth={1} />
                <Text x={63} y={8} width={122} height={24} text={fields.cvsLabel?.trim() || fields.endHouseLabel || ''} fontSize={11} fontStyle="bold" fontFamily="DM Sans, Noto Sans Arabic, sans-serif" fill={TEMPLATE_COLORS.cvsPurple} verticalAlign="middle" ellipsis wrap="none" listening={false} />
              </Group>
            </>
          ) : (
            <>
              {/* Village Name */}
              <Group
                onClick={(e) => {
                  e.cancelBubble = true;
                  triggerEdit('villageName', 'Village Name', headerPos.x + 56, headerPos.y + 4, 158, 32);
                }}
                onTap={(e) => {
                  e.cancelBubble = true;
                  triggerEdit('villageName', 'Village Name', headerPos.x + 56, headerPos.y + 4, 158, 32);
                }}
              >
                <Rect x={2} y={2} width={214} height={36} fill="rgba(255,255,255,0.01)" />
                <Text
                  x={4}
                  y={4}
                  height={32}
                  text="Village"
                  fontSize={13.5}
                  fontStyle="bold"
                  fontFamily="DM Sans, sans-serif"
                  fill="#111827"
                  verticalAlign="middle"
                  listening={false}
                />
                <Text
                  x={56}
                  y={4}
                  width={156}
                  height={32}
                  text={fields.villageName}
                  fontSize={13.5}
                  fontStyle="bold"
                  fontFamily="DM Sans, Noto Naskh Arabic, Noto Sans Arabic, Tahoma, Arial, sans-serif"
                  fill={TEMPLATE_COLORS.titleBlue}
                  verticalAlign="middle"
                  ellipsis
                  wrap="none"
                  listening={false}
                />
                {!fields.villageName && !isExporting && (
                  <Line
                    points={[56, 29, 208, 29]}
                    stroke="#cbd5e1"
                    strokeWidth={1}
                    dash={[3, 3]}
                    listening={false}
                  />
                )}
              </Group>

              {/* 1st House + Blue arrow circle + Pentagon label box */}
              <Group
                x={222}
                y={0}
                onClick={(e) => {
                  e.cancelBubble = true;
                  triggerEdit(
                    'firstHouseLabel',
                    '1st House',
                    headerPos.x + 318,
                    headerPos.y + 5,
                    128,
                    30
                  );
                }}
                onTap={(e) => {
                  e.cancelBubble = true;
                  triggerEdit(
                    'firstHouseLabel',
                    '1st House',
                    headerPos.x + 318,
                    headerPos.y + 5,
                    128,
                    30
                  );
                }}
              >
                <Text
                  x={0}
                  y={4}
                  height={32}
                  text="1st House"
                  fontSize={13}
                  fontStyle="bold"
                  fontFamily="DM Sans, sans-serif"
                  fill="#111827"
                  verticalAlign="middle"
                  listening={false}
                />
                <Group x={80} y={20}>
                  <KonvaSymbolGraphic kind="start_house" size={24} />
                </Group>
                {/* White pentagon arrow banner */}
                <Path
                  data="M 96 7 L 218 7 L 232 20 L 218 33 L 96 33 Z"
                  fill="#ffffff"
                  stroke="#cbd5e1"
                  strokeWidth={1}
                />
                <Text
                  x={101}
                  y={8}
                  width={116}
                  height={24}
                  text={fields.firstHouseLabel}
                  fontSize={12}
                  fontStyle="bold"
                  fontFamily="DM Sans, Noto Sans Arabic, sans-serif"
                  fill="#1129c6"
                  verticalAlign="middle"
                  ellipsis
                  wrap="none"
                  listening={false}
                />
              </Group>

              {/* End House + Red 'U' circle + label */}
              <Group
                x={464}
                y={0}
                onClick={(e) => {
                  e.cancelBubble = true;
                  triggerEdit(
                    'endHouseLabel',
                    'End House',
                    headerPos.x + 566,
                    headerPos.y + 5,
                    128,
                    30
                  );
                }}
                onTap={(e) => {
                  e.cancelBubble = true;
                  triggerEdit(
                    'endHouseLabel',
                    'End House',
                    headerPos.x + 566,
                    headerPos.y + 5,
                    128,
                    30
                  );
                }}
              >
                <Text
                  x={0}
                  y={4}
                  height={32}
                  text="End House"
                  fontSize={13}
                  fontStyle="bold"
                  fontFamily="DM Sans, sans-serif"
                  fill="#111827"
                  verticalAlign="middle"
                  listening={false}
                />
                {/* Red-ringed 'E' indicator */}
                <Group x={86} y={20}>
                  <KonvaSymbolGraphic kind="end_house" size={24} />
                </Group>
                <Rect
                  x={102}
                  y={7}
                  width={128}
                  height={26}
                  fill="#ffffff"
                  stroke="#e2e8f0"
                  strokeWidth={1}
                />
                <Text
                  x={107}
                  y={8}
                  width={118}
                  height={24}
                  text={fields.endHouseLabel}
                  fontSize={12}
                  fontStyle="bold"
                  fontFamily="DM Sans, Noto Sans Arabic, sans-serif"
                  fill="#dc1e1e"
                  verticalAlign="middle"
                  ellipsis
                  wrap="none"
                  listening={false}
                />
              </Group>

              {/* CVS + Purple CVS icon + editable household name box */}
              <Group
                x={704}
                y={0}
                onClick={(e) => {
                  e.cancelBubble = true;
                  triggerEdit(
                    'cvsLabel',
                    'CVS (Household Name)',
                    headerPos.x + 769,
                    headerPos.y + 5,
                    159,
                    30
                  );
                }}
                onTap={(e) => {
                  e.cancelBubble = true;
                  triggerEdit(
                    'cvsLabel',
                    'CVS (Household Name)',
                    headerPos.x + 769,
                    headerPos.y + 5,
                    159,
                    30
                  );
                }}
              >
                <Text
                  x={0}
                  y={4}
                  height={32}
                  text="CVS"
                  fontSize={13}
                  fontStyle="bold"
                  fontFamily="DM Sans, sans-serif"
                  fill="#111827"
                  verticalAlign="middle"
                  listening={false}
                />
                {/* Purple CVS 3-people circle */}
                <Group x={48} y={20} listening={false}>
                  <KonvaSymbolGraphic kind="cvs" size={26} />
                </Group>
                <Rect
                  x={65}
                  y={7}
                  width={159}
                  height={26}
                  fill="#ffffff"
                  stroke="#e2e8f0"
                  strokeWidth={1}
                />
                <Text
                  x={70}
                  y={8}
                  width={149}
                  height={24}
                  text={fields.cvsLabel?.trim() || fields.endHouseLabel || ''}
                  fontSize={12}
                  fontStyle="bold"
                  fontFamily="DM Sans, Noto Sans Arabic, sans-serif"
                  fill={TEMPLATE_COLORS.cvsPurple}
                  verticalAlign="middle"
                  ellipsis
                  wrap="none"
                  listening={false}
                />
              </Group>
            </>
          )}

          {/* Top-right editable Direction Arrow badge (arrow always points UP; letter shows top-of-page direction) */}
          {(() => {
            const dir: MapDirection = fields.direction || 'N';
            const badgeX = isPortrait ? 792 : 956;
            const badgeR = isPortrait ? 16.5 : 17;
            return (
              <Group
                x={badgeX}
                y={20}
                onClick={(e) => {
                  e.cancelBubble = true;
                  triggerEdit(
                    'direction',
                    'Direction',
                    headerPos.x + badgeX - 17,
                    headerPos.y + 42,
                    34,
                    34
                  );
                }}
                onTap={(e) => {
                  e.cancelBubble = true;
                  triggerEdit(
                    'direction',
                    'Direction',
                    headerPos.x + badgeX - 17,
                    headerPos.y + 42,
                    34,
                    34
                  );
                }}
                onMouseEnter={(e) => {
                  if (isExporting) return;
                  const stage = e.target.getStage();
                  if (stage) stage.container().style.cursor = 'pointer';
                }}
                onMouseLeave={(e) => {
                  if (isExporting) return;
                  const stage = e.target.getStage();
                  if (stage) stage.container().style.cursor = '';
                }}
              >
                <Circle
                  x={0}
                  y={0}
                  radius={badgeR}
                  fill="#24457c"
                  stroke={TEMPLATE_COLORS.panelBorder}
                  strokeWidth={1.2}
                />
                <Circle
                  x={0}
                  y={0}
                  radius={badgeR - 2.5}
                  fill="none"
                  stroke="#93c5fd"
                  strokeWidth={0.75}
                  opacity={0.45}
                  listening={false}
                />
                <Path data="M 0 -14 L -4.2 -8.2 L 4.2 -8.2 Z" fill="#ffffff" listening={false} />
                <Text
                  x={-12}
                  y={-3}
                  width={24}
                  height={14}
                  text={dir}
                  fontSize={12}
                  fontStyle="bold"
                  fontFamily="DM Sans, sans-serif"
                  fill="#ffffff"
                  align="center"
                  verticalAlign="middle"
                  listening={false}
                />
              </Group>
            );
          })()}
        </Group>
      </Group>
    );
  }
);

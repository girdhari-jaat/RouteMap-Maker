import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Circle as CircleIcon,
  Eraser,
  Eye,
  EyeOff,
  Home,
  ImagePlus,
  Layers,
  Lock,
  MapPin,
  Minus,
  MousePointer2,
  Pencil,
  Pentagon,
  Shapes,
  Square,
  Trash2,
  Type,
  Unlock,
  X,
} from 'lucide-react';
import {
  FONT_FAMILIES,
  LATIN_FONT,
  LINE_ORDER,
  LINE_PRESETS,
  MAP_SWATCHES,
  SYMBOL_LIBRARY,
  TEXT_BG_SWATCHES,
  UPRIGHT_RTL_FONT,
} from '../../constants/template';
import {
  LAYER_GROUP_META,
  getLayerGroupState,
  getObjectLayerGroup,
  getPageLayerOrder,
} from '../../constants/layers';
import {
  LayerGroupId,
  ShapeKind,
  ToolMode,
} from '../../types/map';
import {
  computeNextHouseNumber,
  countHouses,
  useEditorStore,
} from '../../store/useEditorStore';
import { LinePreviewSvg, SymbolSvg } from '../symbols/SymbolSvg';
import { NumberInput } from '../common/NumberInput';
import { TraceImagePanel } from '../common/TraceImagePanel';

interface LeftSidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  mobileOpen,
  onCloseMobile,
}) => {
  const [openSection, setOpenSection] = useState<string>('lines');
  const [expandedLayer, setExpandedLayer] = useState<LayerGroupId | null>(null);

  const project = useEditorStore((s) => s.project);
  const toolMode = useEditorStore((s) => s.toolMode);
  const activeLineKind = useEditorStore((s) => s.activeLineKind);
  const activeSymbolKind = useEditorStore((s) => s.activeSymbolKind);
  const activeShapeKind = useEditorStore((s) => s.activeShapeKind);
  const textSettings = useEditorStore((s) => s.textSettings);
  const shapeSettings = useEditorStore((s) => s.shapeSettings);
  const selectedIds = useEditorStore((s) => s.selectedIds);

  const setToolMode = useEditorStore((s) => s.setToolMode);
  const setActiveLineKind = useEditorStore((s) => s.setActiveLineKind);
  const setActiveSymbolKind = useEditorStore((s) => s.setActiveSymbolKind);
  const setActiveShapeKind = useEditorStore((s) => s.setActiveShapeKind);
  const updateTextSettings = useEditorStore((s) => s.updateTextSettings);
  const updateShapeSettings = useEditorStore((s) => s.updateShapeSettings);
  const housePlacementMode = useEditorStore((s) => s.housePlacementMode);
  const setHousePlacementMode = useEditorStore((s) => s.setHousePlacementMode);
  const updateHouseSettings = useEditorStore((s) => s.updateHouseSettings);
  const renumberAllHouses = useEditorStore((s) => s.renumberAllHouses);
  const setSelectedIds = useEditorStore((s) => s.setSelectedIds);
  const toggleObjectVisible = useEditorStore((s) => s.toggleObjectVisible);
  const toggleObjectLock = useEditorStore((s) => s.toggleObjectLock);
  const deleteById = useEditorStore((s) => s.deleteById);
  const toggleLayerGroupVisible = useEditorStore((s) => s.toggleLayerGroupVisible);
  const toggleLayerGroupLock = useEditorStore((s) => s.toggleLayerGroupLock);
  const moveLayerGroup = useEditorStore((s) => s.moveLayerGroup);

  const activePage =
    project.pages.find((p) => p.id === project.activePageId) || project.pages[0];
  const totalHouses = countHouses(activePage);
  const nextHouseNum = computeNextHouseNumber(activePage);

  const selectTool = (mode: ToolMode, section?: string) => {
    setToolMode(mode);
    if (section) setOpenSection(section);
  };

  const toggleSection = (key: string) => {
    setOpenSection((prev) => (prev === key ? '' : key));
  };

  const toolRowCls = (active: boolean) =>
    `w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
      active
        ? 'bg-blue-700 text-white shadow-sm'
        : 'text-slate-700 hover:bg-slate-100'
    }`;

  const shapeButtons: Array<{ kind: ShapeKind; label: string; icon: React.ReactNode }> = [
    { kind: 'rectangle', label: 'Rectangle', icon: <Square className="w-3.5 h-3.5" /> },
    { kind: 'circle', label: 'Circle', icon: <CircleIcon className="w-3.5 h-3.5" /> },
    { kind: 'ellipse', label: 'Ellipse', icon: <CircleIcon className="w-3.5 h-3.5 scale-x-125" /> },
    { kind: 'polygon', label: 'Hill / Area', icon: <Pentagon className="w-3.5 h-3.5" /> },
    { kind: 'freehand', label: 'Freehand', icon: <Pencil className="w-3.5 h-3.5" /> },
  ];

  const content = (
    <aside className="w-[236px] h-full bg-white border-r border-slate-200 flex flex-col shrink-0 no-print max-lg:pl-[var(--safe-left)]">
      {/* Mobile / tablet close header */}
      <div className="flex lg:hidden items-center justify-between px-3 py-2 border-b border-slate-200">
        <span className="text-xs font-bold text-slate-900">Map Tools</span>
        <button
          onClick={onCloseMobile}
          title="Close tools panel"
          aria-label="Close tools panel"
          className="p-1.5 rounded hover:bg-slate-100 text-slate-600 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto editor-scroll p-2 space-y-1">
        {/* 1. SELECT */}
        <button
          onClick={() => {
            selectTool('SELECT');
          }}
          className={toolRowCls(toolMode === 'SELECT')}
        >
          <span className="flex items-center gap-2">
            <MousePointer2 className="w-4 h-4" />
            <span>Select &amp; Move</span>
          </span>
        </button>

        {/* 2. ROADS & LINES (Road, Street, Boundaries, FootPrint) */}
        <div className="border-t border-slate-100 pt-1">
          <button
            onClick={() => toggleSection('lines')}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Minus className="w-4 h-4" />
              <span>Roads &amp; Lines</span>
            </span>
            {openSection === 'lines' ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </button>

          {openSection === 'lines' && (
            <div className="space-y-0.5 mt-1 pl-1">
              {LINE_ORDER.map((kind) => {
                const preset = LINE_PRESETS[kind];
                const active = toolMode === 'LINE' && activeLineKind === kind;
                return (
                  <button
                    key={kind}
                    onClick={() => {
                      setActiveLineKind(kind);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="bg-white rounded px-1 py-0.5 flex items-center justify-center shrink-0">
                      <LinePreviewSvg kind={kind} width={38} />
                    </div>
                    <span className="truncate">{preset.label}</span>
                  </button>
                );
              })}
              <p className="text-[10px] text-slate-500 px-2 pt-1 leading-snug">
                {activeLineKind === 'double_arrow'
                  ? 'Drag to draw straight Double Arrow (snaps to 8 angles: H, V, 45°).'
                  : activeLineKind === 'arrow_line'
                    ? 'Drag freehand to draw blue arrow. Lift finger to finish.'
                    : 'Tap points to draw. Double-tap or press Finish to end line.'}
              </p>
            </div>
          )}
        </div>

        {/* 3. TEXT */}
        <div className="border-t border-slate-100 pt-1">
          <button
            onClick={() => {
              selectTool('TEXT', 'text');
            }}
            className={toolRowCls(toolMode === 'TEXT')}
          >
            <span className="flex items-center gap-2">
              <Type className="w-4 h-4" />
              <span>Text (Urdu / EN)</span>
            </span>
            {openSection === 'text' ? (
              <ChevronDown className="w-3.5 h-3.5 opacity-75" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 opacity-75" />
            )}
          </button>

          {openSection === 'text' && (
            <div className="px-2 py-2 space-y-2 bg-slate-50 rounded-md mt-1 text-[11px]">
              <div className="grid grid-cols-3 gap-1">
                <button
                  onClick={() =>
                    updateTextSettings({
                      language: 'en',
                      direction: 'ltr',
                      align: 'left',
                      fontFamily: LATIN_FONT,
                    })
                  }
                  className={`py-1.5 rounded text-xs font-medium cursor-pointer border ${
                    (textSettings.language || (textSettings.direction === 'rtl' ? 'ur' : 'en')) === 'en'
                      ? 'bg-white border-blue-600 text-blue-700'
                      : 'bg-slate-100 border-transparent text-slate-600'
                  }`}
                >
                  EN
                </button>
                <button
                  onClick={() =>
                    updateTextSettings({
                      language: 'ur',
                      direction: 'rtl',
                      align: 'right',
                      fontFamily: UPRIGHT_RTL_FONT,
                    })
                  }
                  className={`py-1.5 rounded text-xs font-medium cursor-pointer border ${
                    (textSettings.language || (textSettings.direction === 'rtl' ? 'ur' : 'en')) === 'ur'
                      ? 'bg-white border-blue-600 text-blue-700'
                      : 'bg-slate-100 border-transparent text-slate-600'
                  }`}
                >
                  اردو
                </button>
                <button
                  onClick={() =>
                    updateTextSettings({
                      language: 'sd',
                      direction: 'rtl',
                      align: 'right',
                      fontFamily: UPRIGHT_RTL_FONT,
                    })
                  }
                  className={`py-1.5 rounded text-xs font-medium cursor-pointer border ${
                    textSettings.language === 'sd'
                      ? 'bg-white border-blue-600 text-blue-700'
                      : 'bg-slate-100 border-transparent text-slate-600'
                  }`}
                >
                  سنڌي
                </button>
              </div>

              <select
                value={textSettings.fontFamily}
                onChange={(e) => updateTextSettings({ fontFamily: e.target.value })}
                className="w-full px-2 py-1 rounded border border-slate-200 bg-white text-slate-800 text-[11px]"
              >
                {FONT_FAMILIES.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-500">Size</span>
                <NumberInput
                  value={textSettings.fontSize}
                  min={8}
                  max={72}
                  step={1}
                  widthClass="w-10"
                  showSteppers
                  onChange={(val) => updateTextSettings({ fontSize: val })}
                />
                <button
                  onClick={() =>
                    updateTextSettings({
                      fontStyle: textSettings.fontStyle.includes('bold')
                        ? textSettings.fontStyle.includes('italic')
                          ? 'italic'
                          : 'normal'
                        : textSettings.fontStyle.includes('italic')
                          ? 'bold italic'
                          : 'bold',
                    })
                  }
                  className={`px-2 py-0.5 rounded font-bold border cursor-pointer ${
                    textSettings.fontStyle.includes('bold')
                      ? 'bg-white border-blue-600 text-blue-700'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  B
                </button>
                <button
                  onClick={() =>
                    updateTextSettings({
                      fontStyle: textSettings.fontStyle.includes('italic')
                        ? textSettings.fontStyle.includes('bold')
                          ? 'bold'
                          : 'normal'
                        : textSettings.fontStyle.includes('bold')
                          ? 'bold italic'
                          : 'italic',
                    })
                  }
                  className={`px-2 py-0.5 rounded italic border cursor-pointer ${
                    textSettings.fontStyle.includes('italic')
                      ? 'bg-white border-blue-600 text-blue-700'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  I
                </button>
              </div>

              <div>
                <div className="text-[10px] text-slate-500 mb-1">Font Color</div>
                <div className="flex flex-wrap gap-1">
                  {MAP_SWATCHES.slice(0, 10).map((c) => (
                    <button
                      key={c}
                      onClick={() => updateTextSettings({ fill: c })}
                      className={`w-4 h-4 rounded-sm border cursor-pointer ${
                        textSettings.fill === c
                          ? 'border-blue-600 ring-1 ring-blue-500'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: c }}
                      title={c}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[10px] text-slate-500 mb-1">Background</div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateTextSettings({ showBackground: false })}
                    className={`w-5 h-5 rounded-sm border overflow-hidden cursor-pointer ${
                      !textSettings.showBackground
                        ? 'border-blue-600 ring-1 ring-blue-500'
                        : 'border-slate-300'
                    }`}
                    title="Transparent (Default)"
                  >
                    <svg viewBox="0 0 16 16" className="w-full h-full">
                      <rect width="16" height="16" fill="#ffffff" />
                      <path d="M0 0h8v8H0zm8 8h8v8H8z" fill="#e2e8f0" />
                      <line
                        x1="2"
                        y1="14"
                        x2="14"
                        y2="2"
                        stroke="#ef4444"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                  {TEXT_BG_SWATCHES.map((bg) => {
                    const active =
                      textSettings.showBackground &&
                      textSettings.backgroundColor === bg.value;
                    return (
                      <button
                        key={bg.value}
                        type="button"
                        onClick={() =>
                          updateTextSettings({
                            showBackground: true,
                            backgroundColor: bg.value,
                          })
                        }
                        className={`w-5 h-5 rounded-sm border cursor-pointer ${
                          active
                            ? 'border-blue-600 ring-1 ring-blue-500'
                            : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: bg.value }}
                        title={bg.label}
                      />
                    );
                  })}
                </div>
              </div>
              <p className="text-[10px] text-slate-500 leading-snug">
                Tap canvas repeatedly to add text boxes. Tool stays active.
              </p>
            </div>
          )}
        </div>

        {/* 3. HOUSES */}
        <div className="border-t border-slate-100 pt-1">
          <button
            onClick={() => selectTool('HOUSE', 'houses')}
            className={toolRowCls(toolMode === 'HOUSE')}
          >
            <span className="flex items-center gap-2">
              <Home className="w-4 h-4" />
              <span>Houses</span>
            </span>
            <span className="text-[10px] font-mono tabular-nums opacity-80">
              #{nextHouseNum}
            </span>
          </button>

          {openSection === 'houses' && (
            <div className="px-2 py-2 space-y-2 bg-slate-50 rounded-md mt-1 text-[11px]">
              <div className="flex items-center justify-between text-slate-600">
                <span>Placed houses</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {totalHouses}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 bg-slate-200/70 p-0.5 rounded-md">
                {(
                  [
                    { id: 'single', label: 'Tap' },
                    { id: 'area', label: 'Area' },
                    { id: 'swipe', label: 'Swipe' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setToolMode('HOUSE');
                      setHousePlacementMode(m.id);
                    }}
                    className={`py-1 rounded text-[10.5px] font-semibold transition-colors cursor-pointer ${
                      housePlacementMode === m.id
                        ? 'bg-blue-700 text-white shadow-xs'
                        : 'text-slate-700 hover:bg-white/80'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <label className="flex flex-col gap-0.5">
                  <span className="text-[10px] text-slate-500">Start #</span>
                  <NumberInput
                    value={activePage.houseSettings.startNumber}
                    min={1}
                    max={99999}
                    widthClass="w-full"
                    onChange={(val) => updateHouseSettings({ startNumber: Math.round(val) })}
                  />
                </label>
                <label className="flex flex-col gap-0.5">
                  <span className="text-[10px] text-slate-500">Next #</span>
                  <NumberInput
                    value={nextHouseNum}
                    min={1}
                    max={99999}
                    widthClass="w-full"
                    onChange={(val) => updateHouseSettings({ nextNumber: Math.round(val) })}
                  />
                </label>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-500">Icon size</span>
                  <NumberInput
                    value={activePage.houseSettings.size}
                    min={14}
                    max={96}
                    step={2}
                    widthClass="w-11"
                    showSteppers
                    onChange={(val) => updateHouseSettings({ size: val })}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-500">No. size</span>
                  <NumberInput
                    value={activePage.houseSettings.numberFontSize}
                    min={7}
                    max={28}
                    step={1}
                    widthClass="w-11"
                    showSteppers
                    onChange={(val) => updateHouseSettings({ numberFontSize: val })}
                  />
                </div>
              </div>

              <div className="pt-1 border-t border-slate-200/80 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-800">
                    Smart FootPrint
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={activePage.houseSettings.smartFootprint !== false}
                    onClick={() =>
                      updateHouseSettings({
                        smartFootprint: activePage.houseSettings.smartFootprint === false,
                      })
                    }
                    className={`px-2.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                      activePage.houseSettings.smartFootprint !== false
                        ? 'bg-[#1d56a8] border-[#1d3c78] text-white'
                        : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {activePage.houseSettings.smartFootprint !== false ? 'ON' : 'OFF'}
                  </button>
                </div>
                <p className="text-[10px] text-slate-500 leading-snug">
                  Auto blue dashed arrow on &gt;20° turn or &gt;1.2× house gap. Long-press an arrow to delete.
                </p>
              </div>

              <button
                onClick={renumberAllHouses}
                disabled={totalHouses === 0}
                className="w-full py-1.5 rounded bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-medium cursor-pointer disabled:opacity-40"
              >
                Renumber All ({activePage.houseSettings.startNumber}–
                {activePage.houseSettings.startNumber + Math.max(0, totalHouses - 1)})
              </button>
              <p className="text-[10px] text-slate-500 leading-snug">
                {housePlacementMode === 'area'
                  ? 'Drag a box over a settlement, then pick 10–25 houses to fill neatly.'
                  : housePlacementMode === 'swipe'
                    ? 'Swipe along a street or lane to stamp evenly spaced houses (1 Undo removes swipe).'
                    : 'Tap repeatedly to place numbered houses. House #1 auto-styles as Start House.'}
              </p>
            </div>
          )}
        </div>

        {/* 4. HOUSES */}

        {/* 5. SYMBOLS */}
        <div className="border-t border-slate-100 pt-1">
          <button
            onClick={() => toggleSection('symbols')}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              <span>Symbols</span>
            </span>
            {openSection === 'symbols' ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </button>

          {openSection === 'symbols' && (
            <div className="grid grid-cols-2 gap-1 mt-1 px-0.5">
              {SYMBOL_LIBRARY.map((sym) => {
                const active = toolMode === 'SYMBOL' && activeSymbolKind === sym.kind;
                return (
                  <button
                    key={sym.kind}
                    onClick={() => {
                      setActiveSymbolKind(sym.kind);
                    }}
                    className={`flex flex-col items-center justify-center gap-1 p-2 rounded-md border text-[10px] font-medium leading-tight cursor-pointer transition-colors ${
                      active
                        ? 'bg-blue-50 border-blue-600 text-blue-800'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <SymbolSvg kind={sym.kind} size={22} />
                    <span className="text-center truncate w-full">{sym.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 6. SHAPES */}
        <div className="border-t border-slate-100 pt-1">
          <button
            onClick={() => toggleSection('shapes')}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Shapes className="w-4 h-4" />
              <span>Shapes &amp; Hills</span>
            </span>
            {openSection === 'shapes' ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </button>

          {openSection === 'shapes' && (
            <div className="px-2 py-2 space-y-2 bg-slate-50 rounded-md mt-1 text-[11px]">
              <div className="grid grid-cols-2 gap-1">
                {shapeButtons.map((b) => {
                  const active = toolMode === 'SHAPE' && activeShapeKind === b.kind;
                  return (
                    <button
                      key={b.kind}
                      onClick={() => {
                        setActiveShapeKind(b.kind);
                      }}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded text-[11px] font-medium border cursor-pointer ${
                        active
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {b.icon}
                      <span className="truncate">{b.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-slate-500">Fill color</span>
                <div className="flex flex-wrap gap-1">
                  {MAP_SWATCHES.map((c) => (
                    <button
                      key={c}
                      onClick={() => updateShapeSettings({ fill: c })}
                      className={`w-4 h-4 rounded-sm border cursor-pointer ${
                        shapeSettings.fill === c
                          ? 'border-blue-600 ring-1 ring-blue-500'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between gap-2">
                <span className="text-[10px] text-slate-500">Opacity</span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={shapeSettings.opacity}
                  onChange={(e) =>
                    updateShapeSettings({ opacity: Number(e.target.value) })
                  }
                  className="w-28"
                />
                <span className="font-mono text-[10px] tabular-nums w-7 text-right">
                  {Math.round(shapeSettings.opacity * 100)}%
                </span>
              </label>
            </div>
          )}
        </div>

        {/* 6.2 ERASER (Below Shapes & Hills) */}
        <div className="border-t border-slate-100 pt-1">
          <button
            onClick={() => {
              selectTool('ERASE');
            }}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs font-medium cursor-pointer transition-colors ${
              toolMode === 'ERASE'
                ? 'bg-red-600 text-white shadow-sm'
                : 'text-slate-700 hover:bg-red-50 hover:text-red-700'
            }`}
          >
            <span className="flex items-center gap-2">
              <Eraser className="w-4 h-4" />
              <span>Eraser (Tap / Drag)</span>
            </span>
          </button>
        </div>

        {/* 6.5 BACKGROUND TRACE IMAGE (Hidden automatically on export) */}
        <div className="border-t border-slate-100 pt-1">
          <button
            onClick={() => toggleSection('trace')}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <ImagePlus className="w-4 h-4 text-blue-700" />
              <span>Trace Image</span>
            </span>
            {activePage.traceImage && (
              <span className="text-[10px] font-semibold text-blue-700">
                {activePage.traceImage.visible ? 'ON' : 'OFF'}
              </span>
            )}
          </button>

          {openSection === 'trace' && (
            <div className="mt-1 pb-1">
              <TraceImagePanel />
            </div>
          )}
        </div>

        {/* 7. GROUPED LAYERS (Roads & Lines, Text, Houses, FootPrint, Symbols, Shapes) */}
        <div className="border-t border-slate-100 pt-1">
          <button
            onClick={() => toggleSection('layers')}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Layers className="w-4 h-4" />
              <span>Layers</span>
            </span>
            <span className="text-[10px] font-mono tabular-nums text-slate-500">
              6
            </span>
          </button>

          {openSection === 'layers' && (
            <div className="mt-1 space-y-1 px-0.5">
              {[...getPageLayerOrder(activePage)].reverse().map((groupId, visualIdx, arr) => {
                const meta = LAYER_GROUP_META[groupId];
                const gState = getLayerGroupState(activePage, groupId);
                const items = activePage.objects.filter(
                  (o) => getObjectLayerGroup(o) === groupId
                );
                const isExpanded = expandedLayer === groupId;

                return (
                  <div
                    key={groupId}
                    className="rounded-md border border-slate-200 bg-white overflow-hidden"
                  >
                    <div className="flex items-center gap-1 px-1.5 py-1.5 text-[11px] hover:bg-slate-50">
                      <button
                        onClick={() =>
                          setExpandedLayer(isExpanded ? null : groupId)
                        }
                        className="p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                        title="Expand group"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3 h-3" />
                        ) : (
                          <ChevronRight className="w-3 h-3" />
                        )}
                      </button>

                      <span
                        className={`flex-1 truncate font-medium ${
                          gState.visible ? 'text-slate-800' : 'text-slate-400 line-through'
                        }`}
                      >
                        {meta.label}
                      </span>

                      <span className="text-[10px] font-mono tabular-nums text-slate-400 mr-0.5">
                        {items.length}
                      </span>

                      <button
                        onClick={() => moveLayerGroup(groupId, 'up')}
                        disabled={groupId === 'shapes' || visualIdx === 0}
                        className="p-0.5 hover:bg-slate-200 rounded disabled:opacity-25 cursor-pointer"
                        title={groupId === 'shapes' ? 'Always in background' : 'Move layer up'}
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => moveLayerGroup(groupId, 'down')}
                        disabled={groupId === 'shapes' || visualIdx >= arr.length - 2}
                        className="p-0.5 hover:bg-slate-200 rounded disabled:opacity-25 cursor-pointer"
                        title={groupId === 'shapes' ? 'Always in background' : 'Move layer down'}
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => toggleLayerGroupVisible(groupId)}
                        className="p-0.5 hover:bg-slate-200 rounded cursor-pointer"
                        title={gState.visible ? 'Hide layer' : 'Show layer'}
                      >
                        {gState.visible ? (
                          <Eye className="w-3 h-3 text-slate-600" />
                        ) : (
                          <EyeOff className="w-3 h-3 text-slate-400" />
                        )}
                      </button>
                      <button
                        onClick={() => toggleLayerGroupLock(groupId)}
                        className="p-0.5 hover:bg-slate-200 rounded cursor-pointer"
                        title={gState.locked ? 'Unlock layer' : 'Lock layer'}
                      >
                        {gState.locked ? (
                          <Lock className="w-3 h-3 text-amber-600" />
                        ) : (
                          <Unlock className="w-3 h-3 text-slate-400" />
                        )}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-slate-100 bg-slate-50 px-1.5 py-1 space-y-0.5 max-h-36 overflow-y-auto editor-scroll">
                        {items.length === 0 ? (
                          <p className="text-[10px] text-slate-400 py-1 px-1">
                            Empty layer
                          </p>
                        ) : (
                          items.map((obj) => {
                            const selected = selectedIds.includes(obj.id);
                            const label =
                              obj.type === 'house'
                                ? `House #${obj.houseNumber}`
                                : obj.type === 'text'
                                  ? obj.text.slice(0, 18) || 'Text'
                                  : obj.type === 'line'
                                    ? LINE_PRESETS[obj.lineKind].label
                                    : obj.type === 'symbol'
                                      ? obj.label || obj.symbolKind.replace(/_/g, ' ')
                                      : obj.shapeKind;
                            return (
                              <div
                                key={obj.id}
                                onClick={() => setSelectedIds([obj.id])}
                                className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] cursor-pointer ${
                                  selected
                                    ? 'bg-blue-100 text-blue-800 font-semibold'
                                    : 'hover:bg-slate-200/70 text-slate-700'
                                }`}
                              >
                                <span className="flex-1 truncate capitalize">{label}</span>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleObjectVisible(obj.id);
                                  }}
                                  className="p-0.5 hover:bg-slate-200 rounded"
                                >
                                  {obj.visible ? (
                                    <Eye className="w-2.5 h-2.5" />
                                  ) : (
                                    <EyeOff className="w-2.5 h-2.5 text-slate-400" />
                                  )}
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleObjectLock(obj.id);
                                  }}
                                  className="p-0.5 hover:bg-slate-200 rounded"
                                >
                                  {obj.locked ? (
                                    <Lock className="w-2.5 h-2.5 text-amber-600" />
                                  ) : (
                                    <Unlock className="w-2.5 h-2.5 text-slate-400" />
                                  )}
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteById(obj.id);
                                  }}
                                  className="p-0.5 hover:bg-red-100 text-red-500 rounded"
                                >
                                  <Trash2 className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Active Mode Indicator */}
      <div className="border-t border-slate-200 px-3 py-2 bg-slate-50 text-[11px] text-slate-600 flex items-center justify-between">
        <span className="truncate font-medium">
          Mode:{' '}
          <strong className="text-slate-900">
            {toolMode === 'LINE'
              ? LINE_PRESETS[activeLineKind].label
              : toolMode === 'SYMBOL'
                ? activeSymbolKind.replace('_', ' ')
                : toolMode === 'SHAPE'
                  ? activeShapeKind
                  : toolMode}
          </strong>
        </span>
        {toolMode !== 'SELECT' && (
          <button
            onClick={() => setToolMode('SELECT')}
            className="text-blue-700 hover:underline font-semibold cursor-pointer"
          >
            Done
          </button>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent left sidebar */}
      <div className="hidden lg:flex h-full">{content}</div>

      {/* Non-blocking floating side panel on tablet / mobile (draw while open) */}
      {mobileOpen && (
        <div className="absolute inset-y-0 left-0 z-[35] flex lg:hidden shadow-2xl no-print">
          {content}
        </div>
      )}
    </>
  );
};

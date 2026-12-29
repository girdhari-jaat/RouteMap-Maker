import React, { useState } from 'react';
import {
  Circle as CircleIcon,
  Eraser,
  Home,
  MapPin,
  Minus,
  MousePointer2,
  Pencil,
  Pentagon,
  Shapes,
  Square,
  Type,
  X,
} from 'lucide-react';
import {
  LINE_ORDER,
  LINE_PRESETS,
  MAP_SWATCHES,
  SYMBOL_LIBRARY,
} from '../../constants/template';
import {
  HouseNumberPosition,
  ShapeKind,
  ToolMode,
} from '../../types/map';
import {
  computeNextHouseNumber,
  useEditorStore,
} from '../../store/useEditorStore';
import { LinePreviewSvg, SymbolSvg } from '../symbols/SymbolSvg';

interface ToolTab {
  mode: ToolMode;
  label: string;
  icon: React.ReactNode;
}

const TOOL_TABS: ToolTab[] = [
  { mode: 'SELECT', label: 'Select', icon: <MousePointer2 className="w-[18px] h-[18px]" /> },
  { mode: 'LINE', label: 'Road', icon: <Minus className="w-[18px] h-[18px] -rotate-12 stroke-[2.6]" /> },
  { mode: 'TEXT', label: 'Text', icon: <Type className="w-[18px] h-[18px]" /> },
  { mode: 'HOUSE', label: 'House', icon: <Home className="w-[18px] h-[18px]" /> },
  { mode: 'SYMBOL', label: 'Symbols', icon: <MapPin className="w-[18px] h-[18px]" /> },
  { mode: 'SHAPE', label: 'Shape', icon: <Shapes className="w-[18px] h-[18px]" /> },
  { mode: 'ERASE', label: 'Erase', icon: <Eraser className="w-[18px] h-[18px]" /> },
];

const SHAPE_OPTIONS: Array<{ kind: ShapeKind; label: string; icon: React.ReactNode }> = [
  { kind: 'rectangle', label: 'Rect', icon: <Square className="w-3.5 h-3.5" /> },
  { kind: 'circle', label: 'Circle', icon: <CircleIcon className="w-3.5 h-3.5" /> },
  { kind: 'ellipse', label: 'Ellipse', icon: <CircleIcon className="w-3.5 h-3.5 scale-x-125" /> },
  { kind: 'polygon', label: 'Area', icon: <Pentagon className="w-3.5 h-3.5" /> },
  { kind: 'freehand', label: 'Draw', icon: <Pencil className="w-3.5 h-3.5" /> },
];

export const MobileToolsBar: React.FC = () => {
  const [trayOpen, setTrayOpen] = useState(false);

  const project = useEditorStore((s) => s.project);
  const toolMode = useEditorStore((s) => s.toolMode);
  const activeLineKind = useEditorStore((s) => s.activeLineKind);
  const activeSymbolKind = useEditorStore((s) => s.activeSymbolKind);
  const activeShapeKind = useEditorStore((s) => s.activeShapeKind);
  const textSettings = useEditorStore((s) => s.textSettings);

  const setToolMode = useEditorStore((s) => s.setToolMode);
  const setActiveLineKind = useEditorStore((s) => s.setActiveLineKind);
  const setActiveSymbolKind = useEditorStore((s) => s.setActiveSymbolKind);
  const setActiveShapeKind = useEditorStore((s) => s.setActiveShapeKind);
  const updateTextSettings = useEditorStore((s) => s.updateTextSettings);
  const updateHouseSettings = useEditorStore((s) => s.updateHouseSettings);

  const activePage =
    project.pages.find((p) => p.id === project.activePageId) || project.pages[0];
  const nextHouseNum = computeNextHouseNumber(activePage);
  const smartFootprintOn = activePage.houseSettings.smartFootprint ?? true;

  const handleTabClick = (mode: ToolMode) => {
    if (mode === 'SELECT' || mode === 'ERASE') {
      setToolMode(mode);
      setTrayOpen(false);
      return;
    }
    if (toolMode === mode) {
      setTrayOpen((v) => !v);
    } else {
      setToolMode(mode);
      setTrayOpen(true);
    }
  };

  return (
    <div className="md:hidden shrink-0 z-20 relative no-print bg-white border-t border-slate-200">
      {/* Compact quick-picker strip directly above the bottom map tools bar */}
      {trayOpen && toolMode !== 'SELECT' && toolMode !== 'ERASE' && (
        <div className="border-b border-slate-200 bg-slate-50/95 px-2 py-2 flex items-center gap-2">
          <div className="flex-1 min-w-0 overflow-x-auto editor-scroll flex items-center gap-1.5">
            {toolMode === 'LINE' &&
              LINE_ORDER.map((lk) => {
                const p = LINE_PRESETS[lk];
                const active = activeLineKind === lk;
                return (
                  <button
                    key={lk}
                    type="button"
                    onClick={() => setActiveLineKind(lk)}
                    className={`flex flex-col items-center justify-center px-2.5 py-1.5 rounded-lg border shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-50 border-blue-600 text-blue-900 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    <LinePreviewSvg kind={lk} width={36} />
                    <span className="text-[10px] font-semibold mt-0.5 whitespace-nowrap">
                      {p.label.replace(' Boundary', '')}
                    </span>
                  </button>
                );
              })}

            {toolMode === 'SYMBOL' &&
              SYMBOL_LIBRARY.map((sym) => {
                const active = activeSymbolKind === sym.kind;
                return (
                  <button
                    key={sym.kind}
                    type="button"
                    onClick={() => setActiveSymbolKind(sym.kind)}
                    className={`flex flex-col items-center justify-center min-w-[54px] px-1.5 py-1 rounded-lg border shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-50 border-blue-600 text-blue-900 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    <SymbolSvg kind={sym.kind} size={22} />
                    <span className="text-[9.5px] font-medium mt-0.5 whitespace-nowrap max-w-[58px] truncate">
                      {sym.label}
                    </span>
                  </button>
                );
              })}

            {toolMode === 'SHAPE' &&
              SHAPE_OPTIONS.map((sh) => {
                const active = activeShapeKind === sh.kind;
                return (
                  <button
                    key={sh.kind}
                    type="button"
                    onClick={() => setActiveShapeKind(sh.kind)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-700 border-blue-700 text-white'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    {sh.icon}
                    <span>{sh.label}</span>
                  </button>
                );
              })}

            {toolMode === 'HOUSE' && (
              <>
                <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 shrink-0 text-[11px] font-semibold text-slate-700 tabular-nums">
                  <span>Next:</span>
                  <span className="text-blue-700">#{nextHouseNum}</span>
                </div>
                <div className="flex items-center rounded-lg bg-white border border-slate-200 shrink-0 overflow-hidden">
                  <button
                    type="button"
                    onClick={() =>
                      updateHouseSettings({
                        size: Math.max(16, activePage.houseSettings.size - 2),
                      })
                    }
                    className="px-2.5 py-1.5 text-xs font-bold text-slate-700 active:bg-slate-100 cursor-pointer"
                  >
                    −
                  </button>
                  <span className="px-1.5 text-[11px] font-semibold text-slate-800 tabular-nums">
                    {activePage.houseSettings.size}px
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateHouseSettings({
                        size: Math.min(80, activePage.houseSettings.size + 2),
                      })
                    }
                    className="px-2.5 py-1.5 text-xs font-bold text-slate-700 active:bg-slate-100 cursor-pointer"
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateHouseSettings({ smartFootprint: !smartFootprintOn })
                  }
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold shrink-0 whitespace-nowrap cursor-pointer ${
                    smartFootprintOn
                      ? 'bg-blue-700 border-blue-700 text-white'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  FootPrint: {smartFootprintOn ? 'ON' : 'OFF'}
                </button>
                {(['inside', 'bottom', 'top', 'right'] as HouseNumberPosition[]).map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => updateHouseSettings({ numberPosition: pos })}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold capitalize shrink-0 cursor-pointer ${
                      activePage.houseSettings.numberPosition === pos
                        ? 'bg-slate-800 border-slate-800 text-white'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </>
            )}

            {toolMode === 'TEXT' && (
              <>
                <div className="flex items-center rounded-lg bg-white border border-slate-200 shrink-0 overflow-hidden">
                  <button
                    type="button"
                    onClick={() =>
                      updateTextSettings({
                        direction: 'ltr',
                        align: 'left',
                        fontFamily: '"DM Sans", sans-serif',
                      })
                    }
                    className={`px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                      textSettings.direction === 'ltr'
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-700'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateTextSettings({
                        direction: 'rtl',
                        align: 'right',
                        fontFamily: '"Noto Nastaliq Urdu", "Noto Sans Arabic", serif',
                      })
                    }
                    className={`px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                      textSettings.direction === 'rtl'
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-700'
                    }`}
                  >
                    اردو
                  </button>
                </div>
                <div className="flex items-center rounded-lg bg-white border border-slate-200 shrink-0 overflow-hidden">
                  <button
                    type="button"
                    onClick={() =>
                      updateTextSettings({
                        fontSize: Math.max(8, textSettings.fontSize - 2),
                      })
                    }
                    className="px-2.5 py-1.5 text-xs font-bold text-slate-700 active:bg-slate-100 cursor-pointer"
                  >
                    −
                  </button>
                  <span className="px-1.5 text-[11px] font-semibold text-slate-800 tabular-nums">
                    {textSettings.fontSize}px
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateTextSettings({
                        fontSize: Math.min(72, textSettings.fontSize + 2),
                      })
                    }
                    className="px-2.5 py-1.5 text-xs font-bold text-slate-700 active:bg-slate-100 cursor-pointer"
                  >
                    +
                  </button>
                </div>
                {MAP_SWATCHES.slice(0, 6).map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => updateTextSettings({ fill: hex })}
                    className={`w-6 h-6 rounded-full border shrink-0 cursor-pointer ${
                      textSettings.fill === hex
                        ? 'border-blue-600 ring-2 ring-blue-200'
                        : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Text color ${hex}`}
                  />
                ))}
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setTrayOpen(false)}
            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-200 shrink-0 cursor-pointer"
            aria-label="Close options"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Primary 7-Tool Bottom Bar */}
      <nav
        aria-label="Map tools"
        className="grid grid-cols-7 h-[54px] bg-white"
      >
        {TOOL_TABS.map((tab) => {
          const active = toolMode === tab.mode;
          const isErase = tab.mode === 'ERASE';
          return (
            <button
              key={tab.mode}
              type="button"
              onClick={() => handleTabClick(tab.mode)}
              className={`relative flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer select-none ${
                active
                  ? isErase
                    ? 'text-red-700 bg-red-50/80'
                    : 'text-blue-700 bg-blue-50/70'
                  : 'text-slate-600 active:bg-slate-100'
              }`}
            >
              {active && (
                <span
                  className={`absolute top-0 left-1.5 right-1.5 h-0.5 rounded-b ${
                    isErase ? 'bg-red-600' : 'bg-blue-700'
                  }`}
                />
              )}
              {tab.icon}
              <span className="text-[9.5px] font-semibold leading-none">
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

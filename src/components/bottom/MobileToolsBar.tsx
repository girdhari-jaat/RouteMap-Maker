import React, { useEffect, useRef, useState } from 'react';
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
  LATIN_FONT,
  LINE_ORDER,
  LINE_PRESETS,
  MAP_SWATCHES,
  SYMBOL_LIBRARY,
  TEXT_BG_SWATCHES,
  UPRIGHT_RTL_FONT,
} from '../../constants/template';
import {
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
  { mode: 'LINE', label: 'Lines', icon: <Minus className="w-[18px] h-[18px] -rotate-12 stroke-[2.6]" /> },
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
  const rootRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!trayOpen) return;

    const isLandscapeDrawer = () =>
      window.matchMedia('(max-height: 500px) and (orientation: landscape)').matches;

    const handleDocPointerDown = (e: PointerEvent) => {
      if (!isLandscapeDrawer()) return;
      const target = e.target as Node | null;
      if (rootRef.current && target && !rootRef.current.contains(target)) {
        setTrayOpen(false);
      }
    };

    document.addEventListener('pointerdown', handleDocPointerDown, true);
    return () => {
      document.removeEventListener('pointerdown', handleDocPointerDown, true);
    };
  }, [trayOpen]);

  const project = useEditorStore((s) => s.project);
  const toolMode = useEditorStore((s) => s.toolMode);
  const activeLineKind = useEditorStore((s) => s.activeLineKind);
  const activeSymbolKind = useEditorStore((s) => s.activeSymbolKind);
  const activeShapeKind = useEditorStore((s) => s.activeShapeKind);
  const textSettings = useEditorStore((s) => s.textSettings);
  const housePlacementMode = useEditorStore((s) => s.housePlacementMode);
  const editingTextId = useEditorStore((s) => s.editingTextId);
  const editingTemplateField = useEditorStore((s) => s.editingTemplateField);
  const isTyping = editingTextId !== null || editingTemplateField !== null;

  const setToolMode = useEditorStore((s) => s.setToolMode);
  const setHousePlacementMode = useEditorStore((s) => s.setHousePlacementMode);
  const setActiveLineKind = useEditorStore((s) => s.setActiveLineKind);
  const setActiveSymbolKind = useEditorStore((s) => s.setActiveSymbolKind);
  const setActiveShapeKind = useEditorStore((s) => s.setActiveShapeKind);
  const updateTextSettings = useEditorStore((s) => s.updateTextSettings);
  const updateHouseSettings = useEditorStore((s) => s.updateHouseSettings);

  const activePage =
    project.pages.find((p) => p.id === project.activePageId) || project.pages[0];
  const nextHouseNum = computeNextHouseNumber(activePage);
  const smartFootprintOn = activePage.houseSettings.smartFootprint ?? true;
  const trayVisible = !isTyping && trayOpen && toolMode !== 'SELECT' && toolMode !== 'ERASE';

  useEffect(() => {
    const rootStyle = document.documentElement.style;
    const landscapeMq = window.matchMedia(
      '(orientation: landscape) and (min-width: 520px) and (max-height: 600px)'
    );
    const desktopMq = window.matchMedia('(min-width: 1024px)');

    const syncOffsets = () => {
      const el = trayRef.current;
      if (!trayVisible || !el || desktopMq.matches) {
        rootStyle.setProperty('--mobile-tray-h', '0px');
        rootStyle.setProperty('--mobile-tray-w', '0px');
        return;
      }
      if (landscapeMq.matches) {
        rootStyle.setProperty('--mobile-tray-h', '0px');
        rootStyle.setProperty('--mobile-tray-w', `${el.offsetWidth}px`);
      } else {
        rootStyle.setProperty('--mobile-tray-h', `${el.offsetHeight}px`);
        rootStyle.setProperty('--mobile-tray-w', '0px');
      }
    };

    syncOffsets();
    const ro = new ResizeObserver(syncOffsets);
    if (trayRef.current) ro.observe(trayRef.current);
    landscapeMq.addEventListener('change', syncOffsets);
    desktopMq.addEventListener('change', syncOffsets);
    window.addEventListener('resize', syncOffsets);

    return () => {
      ro.disconnect();
      landscapeMq.removeEventListener('change', syncOffsets);
      desktopMq.removeEventListener('change', syncOffsets);
      window.removeEventListener('resize', syncOffsets);
      rootStyle.setProperty('--mobile-tray-h', '0px');
      rootStyle.setProperty('--mobile-tray-w', '0px');
    };
  }, [trayVisible, toolMode]);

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
    <div
      ref={rootRef}
      className={`${
        isTyping ? 'hidden' : 'hidden compact-tools:flex'
      } order-2 lg:order-none phone-landscape:order-1 flex-col phone-landscape:flex-row shrink-0 z-30 relative no-print bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-4px_18px_rgba(15,23,42,0.06)] phone-landscape:border-t-0 phone-landscape:border-r phone-landscape:shadow-none phone-landscape:h-full phone-landscape:pl-[var(--safe-left)] phone-landscape:pb-[var(--safe-bottom)]`}
    >
      {/* Quick-picker tray: horizontal strip above bar in portrait, vertical drawer beside side bar in landscape */}
      {trayOpen && toolMode !== 'SELECT' && toolMode !== 'ERASE' && (
        <div
          ref={trayRef}
          className="animate-sheet-up absolute left-0 right-0 bottom-full z-30 border-t border-b border-slate-200/80 bg-slate-50/95 backdrop-blur-md shadow-[0_-8px_24px_rgba(15,23,42,0.12)] px-2.5 pt-1.5 pb-2.5 flex flex-col phone-landscape:flex-col gap-1.5 phone-landscape:left-full phone-landscape:right-auto phone-landscape:top-0 phone-landscape:bottom-0 phone-landscape:w-[162px] phone-landscape:items-stretch phone-landscape:border-t-0 phone-landscape:border-b-0 phone-landscape:border-r phone-landscape:shadow-2xl"
        >
          <div className="w-8 h-1 rounded-full bg-slate-300/90 mx-auto shrink-0 phone-landscape:hidden" />
          <div className="flex items-center gap-2 phone-landscape:flex-col phone-landscape:items-stretch phone-landscape:flex-1 phone-landscape:min-h-0">
          <div className="flex-1 min-w-0 min-h-0 overflow-x-auto phone-landscape:overflow-x-hidden phone-landscape:overflow-y-auto editor-scroll flex items-center phone-landscape:flex-col phone-landscape:items-stretch gap-1.5">
            {toolMode === 'LINE' && (
              <div className="grid grid-rows-2 grid-flow-col auto-cols-[minmax(52px,auto)] gap-1 phone-landscape:grid-cols-2 phone-landscape:grid-rows-none phone-landscape:grid-flow-row phone-landscape:auto-cols-auto phone-landscape:w-full phone-landscape:gap-1.5">
                {LINE_ORDER.map((lk) => {
                  const p = LINE_PRESETS[lk];
                  const active = activeLineKind === lk;
                  return (
                    <button
                      key={lk}
                      type="button"
                      onClick={() => setActiveLineKind(lk)}
                      className={`flex flex-col items-center justify-center px-2 py-1 phone-landscape:px-1 phone-landscape:py-1.5 rounded-lg border shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-50 border-blue-600 text-blue-900 shadow-xs'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <LinePreviewSvg kind={lk} width={30} />
                      <span className="text-[9.5px] font-semibold mt-0.5 whitespace-nowrap phone-landscape:whitespace-normal phone-landscape:text-center phone-landscape:leading-tight">
                        {p.label.replace(' Boundary', '')}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {toolMode === 'SYMBOL' && (
              <div className="grid grid-rows-2 grid-flow-col auto-cols-[minmax(54px,auto)] gap-1 phone-landscape:grid-cols-2 phone-landscape:grid-rows-none phone-landscape:grid-flow-row phone-landscape:auto-cols-auto phone-landscape:w-full phone-landscape:gap-1.5">
                {SYMBOL_LIBRARY.map((sym) => {
                  const active = activeSymbolKind === sym.kind;
                  return (
                    <button
                      key={sym.kind}
                      type="button"
                      onClick={() => setActiveSymbolKind(sym.kind)}
                      className={`flex flex-col items-center justify-center min-w-[54px] phone-landscape:min-w-0 px-1.5 py-1 rounded-lg border shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-50 border-blue-600 text-blue-900 shadow-xs'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <SymbolSvg kind={sym.kind} size={20} />
                      <span className="text-[9.5px] font-medium mt-0.5 whitespace-nowrap max-w-[64px] phone-landscape:max-w-full truncate">
                        {sym.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {toolMode === 'SHAPE' && (
              <div className="grid grid-cols-3 gap-1.5 w-full phone-landscape:grid-cols-2">
                {SHAPE_OPTIONS.map((sh) => {
                  const active = activeShapeKind === sh.kind;
                  return (
                    <button
                      key={sh.kind}
                      type="button"
                      onClick={() => setActiveShapeKind(sh.kind)}
                      className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 phone-landscape:px-1.5 phone-landscape:py-2 rounded-lg border text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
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
              </div>
            )}

            {toolMode === 'HOUSE' && (
              <>
                <div className="flex items-center rounded-lg bg-slate-200/80 p-0.5 shrink-0 phone-landscape:grid phone-landscape:grid-cols-3 phone-landscape:w-full">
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
                      onClick={() => setHousePlacementMode(m.id)}
                      className={`px-2.5 py-1 phone-landscape:px-1 rounded-md text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        housePlacementMode === m.id
                          ? 'bg-blue-700 text-white shadow-xs'
                          : 'text-slate-700'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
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
              </>
            )}

            {toolMode === 'TEXT' && (
              <div className="flex flex-col gap-1.5 w-full">
                <div className="flex items-center gap-1.5 phone-landscape:flex-wrap">
                  <div className="flex items-center rounded-lg bg-white border border-slate-200 shrink-0 overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        updateTextSettings({
                          language: 'en',
                          direction: 'ltr',
                          align: 'left',
                          fontFamily: LATIN_FONT,
                        })
                      }
                      className={`px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                        (textSettings.language || (textSettings.direction === 'rtl' ? 'ur' : 'en')) === 'en'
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
                          language: 'ur',
                          direction: 'rtl',
                          align: 'right',
                          fontFamily: UPRIGHT_RTL_FONT,
                        })
                      }
                      className={`px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                        (textSettings.language || (textSettings.direction === 'rtl' ? 'ur' : 'en')) === 'ur'
                          ? 'bg-blue-700 text-white'
                          : 'text-slate-700'
                      }`}
                    >
                      اردو
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateTextSettings({
                          language: 'sd',
                          direction: 'rtl',
                          align: 'right',
                          fontFamily: UPRIGHT_RTL_FONT,
                        })
                      }
                      className={`px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                        textSettings.language === 'sd'
                          ? 'bg-blue-700 text-white'
                          : 'text-slate-700'
                      }`}
                    >
                      سنڌي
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
                      className="px-2 py-1 text-xs font-bold text-slate-700 active:bg-slate-100 cursor-pointer"
                    >
                      −
                    </button>
                    <span className="px-1 text-[11px] font-semibold text-slate-800 tabular-nums">
                      {textSettings.fontSize}px
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateTextSettings({
                          fontSize: Math.min(72, textSettings.fontSize + 2),
                        })
                      }
                      className="px-2 py-1 text-xs font-bold text-slate-700 active:bg-slate-100 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                  <div className="flex items-center gap-1 phone-landscape:flex-wrap">
                    {MAP_SWATCHES.slice(0, 6).map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => updateTextSettings({ fill: hex })}
                        className={`w-5 h-5 rounded-full border shrink-0 cursor-pointer ${
                          textSettings.fill === hex
                            ? 'border-blue-600 ring-2 ring-blue-200'
                            : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={`Text color ${hex}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 phone-landscape:flex-wrap">
                  <span className="text-[10px] font-semibold text-slate-500 shrink-0">
                    BG:
                  </span>
                  <button
                    type="button"
                    onClick={() => updateTextSettings({ showBackground: false })}
                    className={`w-6 h-6 rounded-full border overflow-hidden shrink-0 cursor-pointer ${
                      !textSettings.showBackground
                        ? 'border-blue-600 ring-2 ring-blue-200'
                        : 'border-slate-300'
                    }`}
                    title="Transparent (Default)"
                    aria-label="Transparent background"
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
                        className={`w-6 h-6 rounded-full border shrink-0 cursor-pointer ${
                          active
                            ? 'border-blue-600 ring-2 ring-blue-200'
                            : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: bg.value }}
                        title={bg.label}
                        aria-label={`Background ${bg.label}`}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setTrayOpen(false)}
            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-500 bg-white border border-slate-200/80 hover:bg-slate-100 active:scale-95 shrink-0 cursor-pointer phone-landscape:order-first phone-landscape:self-end transition-all"
            aria-label="Close options"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          </div>
        </div>
      )}

      {/* Primary 7-Tool Bar: Horizontal Grid at Bottom (Portrait) / Vertical Strip on Left Side (Landscape) */}
      <nav
        aria-label="Map tools"
        className="grid grid-cols-7 h-[60px] px-1 phone-landscape:px-0 phone-landscape:flex phone-landscape:flex-col phone-landscape:w-[56px] phone-landscape:h-full phone-landscape:overflow-y-auto phone-landscape:editor-scroll bg-transparent"
      >
        {TOOL_TABS.map((tab) => {
          const active = toolMode === tab.mode;
          const isErase = tab.mode === 'ERASE';
          const isHouse = tab.mode === 'HOUSE';
          const activeText = isErase
            ? 'text-red-700'
            : isHouse
              ? 'text-emerald-700'
              : 'text-blue-700';
          const activeIconBg = isErase
            ? 'bg-red-100/90'
            : isHouse
              ? 'bg-emerald-100/90'
              : 'bg-blue-100/90';
          return (
            <button
              key={tab.mode}
              type="button"
              onClick={() => handleTabClick(tab.mode)}
              className={`relative flex flex-col items-center justify-center gap-0.5 phone-landscape:py-2 phone-landscape:min-h-[48px] phone-landscape:w-full phone-landscape:shrink-0 transition-all duration-150 cursor-pointer select-none active:scale-[0.94] ${
                active ? activeText : 'text-slate-600'
              }`}
            >
              <span
                className={`flex items-center justify-center w-10 h-7 rounded-full transition-colors duration-150 ${
                  active ? activeIconBg : 'bg-transparent'
                }`}
              >
                {tab.icon}
              </span>
              <span className="text-[9.5px] font-semibold leading-none tracking-tight">
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

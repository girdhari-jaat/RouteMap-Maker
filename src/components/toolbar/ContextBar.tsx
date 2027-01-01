import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  BoxSelect,
  Copy,
  Edit3,
  Eraser,
  Lock,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  LATIN_FONT,
  LINE_PRESETS,
  MAP_SWATCHES,
  SYMBOL_LIBRARY,
  TEXT_BG_SWATCHES,
  UPRIGHT_RTL_FONT,
  deriveShapeStrokeColor,
} from '../../constants/template';
import {
  HouseObject,
  HouseStatus,
  LineObject,
  LineStyle,
  ShapeObject,
  SymbolObject,
  TextObject,
} from '../../types/map';
import { isLinearSymbolLineKind } from '../../utils/linearSymbols';
import { useEditorStore } from '../../store/useEditorStore';
import { computeSettlementCounts } from '../../utils/mapTools';
import { applyCapitalizeWithCursor } from '../../utils/text';
import { NumberInput } from '../common/NumberInput';

export const ContextBar: React.FC = () => {
  const project = useEditorStore((s) => s.project);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const toolMode = useEditorStore((s) => s.toolMode);
  const lineSettings = useEditorStore((s) => s.lineSettings);
  const activeSymbolKind = useEditorStore((s) => s.activeSymbolKind);
  const activeSymbolSize = useEditorStore((s) => s.activeSymbolSize);
  const updateLineSettings = useEditorStore((s) => s.updateLineSettings);
  const setActiveSymbolSize = useEditorStore((s) => s.setActiveSymbolSize);
  const setToolMode = useEditorStore((s) => s.setToolMode);
  const updateObject = useEditorStore((s) => s.updateObject);
  const setHouseStatus = useEditorStore((s) => s.setHouseStatus);
  const setEditingTextId = useEditorStore((s) => s.setEditingTextId);
  const bringForward = useEditorStore((s) => s.bringForward);
  const sendBackward = useEditorStore((s) => s.sendBackward);
  const toggleObjectLock = useEditorStore((s) => s.toggleObjectLock);
  const duplicateSelected = useEditorStore((s) => s.duplicateSelected);
  const deleteSelected = useEditorStore((s) => s.deleteSelected);
  const editingTextId = useEditorStore((s) => s.editingTextId);
  const editingTemplateField = useEditorStore((s) => s.editingTemplateField);
  const groupSelectMode = useEditorStore((s) => s.groupSelectMode);
  const toggleGroupSelectMode = useEditorStore((s) => s.toggleGroupSelectMode);

  if (
    (editingTextId !== null || editingTemplateField !== null) &&
    typeof window !== 'undefined' &&
    window.matchMedia('(max-width: 1023px)').matches
  ) {
    return null;
  }

  // Pre-draw / pre-place tool bar right below the top bar
  if (selectedIds.length === 0) {
    if (toolMode === 'LINE') {
      const preset = LINE_PRESETS[lineSettings.kind];
      const styled = isLinearSymbolLineKind(lineSettings.kind);
      return (
        <div className="absolute top-0 left-0 right-0 z-30 min-h-[38px] bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_2px_10px_rgba(15,23,42,0.06)] px-2.5 py-1 flex items-center gap-2 overflow-x-auto mobile-portrait:flex-wrap mobile-portrait:overflow-x-visible mobile-portrait:gap-x-1.5 mobile-portrait:gap-y-1.5 mobile-portrait:py-1.5 editor-scroll text-xs shrink-0 no-print">
          <div className="contents mobile-portrait:flex mobile-portrait:items-center mobile-portrait:gap-1.5 mobile-portrait:w-full">
            <span className="font-semibold text-blue-700 whitespace-nowrap">
              {preset?.label || 'Line'}
            </span>
            <div className="flex items-center gap-1 whitespace-nowrap text-slate-600">
              <span>Size</span>
              <NumberInput
                value={lineSettings.strokeWidth}
                min={1}
                max={48}
                step={0.5}
                widthClass="w-11 mobile-portrait:w-9"
                showSteppers
                title="Line thickness"
                onChange={(val) => updateLineSettings({ strokeWidth: val })}
              />
            </div>
            {!styled && (
              <>
                <select
                  value={lineSettings.lineStyle}
                  onChange={(e) =>
                    updateLineSettings({ lineStyle: e.target.value as LineStyle })
                  }
                  className="px-1.5 mobile-portrait:px-1 py-0.5 border border-slate-300 rounded bg-white text-slate-800"
                >
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
                  <option value="dotted">Dotted</option>
                </select>
                {lineSettings.kind !== 'double_arrow' && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateLineSettings({ arrowStart: !lineSettings.arrowStart })}
                      className={`px-1.5 mobile-portrait:px-1 py-0.5 rounded border cursor-pointer whitespace-nowrap ${
                        lineSettings.arrowStart
                          ? 'bg-blue-50 border-blue-500 text-blue-700'
                          : 'border-slate-300 text-slate-600'
                      }`}
                    >
                      ← Start
                    </button>
                    <button
                      type="button"
                      onClick={() => updateLineSettings({ arrowEnd: !lineSettings.arrowEnd })}
                      className={`px-1.5 mobile-portrait:px-1 py-0.5 rounded border cursor-pointer whitespace-nowrap ${
                        lineSettings.arrowEnd
                          ? 'bg-blue-50 border-blue-500 text-blue-700'
                          : 'border-slate-300 text-slate-600'
                      }`}
                    >
                      End →
                    </button>
                  </>
                )}
              </>
            )}
          </div>
          {!styled && (
            <div className="flex items-center gap-0.5 mobile-portrait:gap-1 mobile-portrait:w-full">
              {MAP_SWATCHES.slice(0, 8).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => updateLineSettings({ stroke: c })}
                  className={`w-4 h-4 mobile-portrait:w-5 mobile-portrait:h-5 rounded-sm border cursor-pointer shrink-0 ${
                    lineSettings.stroke === c
                      ? 'border-blue-600 ring-1 ring-blue-400'
                      : 'border-slate-300'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          )}
        </div>
      );
    }

    if (toolMode === 'SYMBOL') {
      const meta = SYMBOL_LIBRARY.find((m) => m.kind === activeSymbolKind);
      return (
        <div className="absolute top-0 left-0 right-0 z-30 min-h-[38px] bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_2px_10px_rgba(15,23,42,0.06)] px-2.5 py-1 flex items-center gap-2 overflow-x-auto editor-scroll text-xs shrink-0 no-print">
          <span className="font-semibold text-blue-700 whitespace-nowrap">
            {meta?.label || activeSymbolKind.replace('_', ' ')}
          </span>
          <div className="flex items-center gap-1 whitespace-nowrap text-slate-600">
            <span>Size</span>
            <NumberInput
              value={activeSymbolSize}
              min={14}
              max={180}
              step={2}
              widthClass="w-12"
              showSteppers
              title="Symbol size"
              onChange={(val) => setActiveSymbolSize(val)}
            />
          </div>
          <span className="text-[11px] text-slate-400 whitespace-nowrap">
            Tap canvas to place
          </span>
        </div>
      );
    }

    if (toolMode === 'ERASE') {
      return (
        <div className="absolute top-0 left-0 right-0 z-30 min-h-[38px] bg-red-50/95 backdrop-blur-md border-b border-red-200 shadow-[0_2px_10px_rgba(15,23,42,0.06)] px-2.5 py-1 flex items-center justify-between gap-2 overflow-x-auto editor-scroll text-xs shrink-0 no-print">
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="flex items-center gap-1 font-semibold text-red-700">
              <Eraser className="w-3.5 h-3.5" />
              Eraser
            </span>
            <span className="text-[11px] text-red-600/90">
              Tap or swipe any unlocked item to erase · Undo restores
            </span>
          </div>
          <button
            type="button"
            onClick={() => setToolMode('SELECT')}
            className="px-2.5 py-0.5 rounded bg-white border border-red-300 text-red-700 font-semibold hover:bg-red-100 cursor-pointer shrink-0"
          >
            Done
          </button>
        </div>
      );
    }

    if (groupSelectMode) {
      return (
        <div className="absolute top-0 left-0 right-0 z-30 min-h-[38px] bg-blue-50/95 backdrop-blur-md border-b border-blue-200 shadow-[0_2px_10px_rgba(15,23,42,0.06)] px-2.5 py-1 flex items-center justify-between gap-2 overflow-x-auto editor-scroll text-xs shrink-0 no-print">
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="flex items-center gap-1 font-semibold text-blue-700">
              <BoxSelect className="w-3.5 h-3.5" />
              Group Select
            </span>
            <span className="text-[11px] text-blue-600/90">
              Drag a box on canvas or tap multiple items to select together
            </span>
          </div>
          <button
            type="button"
            onClick={toggleGroupSelectMode}
            className="px-2.5 py-0.5 rounded bg-white border border-blue-300 text-blue-700 font-semibold hover:bg-blue-100 cursor-pointer shrink-0"
          >
            Done
          </button>
        </div>
      );
    }

    return null;
  }

  const activePage =
    project.pages.find((p) => p.id === project.activePageId) || project.pages[0];
  const singleObj =
    selectedIds.length === 1
      ? activePage.objects.find((o) => o.id === selectedIds[0]) || null
      : null;

  const btnCls =
    'flex items-center justify-center w-7 h-7 mobile-portrait:w-6 mobile-portrait:h-6 rounded hover:bg-slate-100 text-slate-700 cursor-pointer shrink-0';

  const actionsEl = (
    <div className="flex items-center gap-0.5 shrink-0 ml-auto md:pl-2.5 md:border-l md:border-slate-200">
      <button onClick={() => bringForward()} className={btnCls} title="Bring Forward">
        <ArrowUp className="w-3.5 h-3.5" />
      </button>
      <button onClick={() => sendBackward()} className={btnCls} title="Send Backward">
        <ArrowDown className="w-3.5 h-3.5" />
      </button>
      {singleObj && (
        <button
          onClick={() => toggleObjectLock(singleObj.id)}
          className={btnCls}
          title={singleObj.locked ? 'Unlock' : 'Lock'}
        >
          {singleObj.locked ? (
            <Lock className="w-3.5 h-3.5 text-amber-600" />
          ) : (
            <Unlock className="w-3.5 h-3.5" />
          )}
        </button>
      )}
      <button onClick={duplicateSelected} className={btnCls} title="Duplicate">
        <Copy className="w-3.5 h-3.5" />
      </button>
      <button
        onClick={deleteSelected}
        className="flex items-center justify-center w-7 h-7 mobile-portrait:w-6 mobile-portrait:h-6 rounded hover:bg-red-50 text-red-600 cursor-pointer shrink-0"
        title="Delete"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  return (
    <div className="absolute top-0 left-0 right-0 z-30 min-h-[38px] bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_2px_10px_rgba(15,23,42,0.06)] px-2.5 py-1 flex items-center gap-2 overflow-x-auto mobile-portrait:flex-wrap mobile-portrait:overflow-x-visible mobile-portrait:gap-x-1.5 mobile-portrait:gap-y-1.5 mobile-portrait:py-1.5 editor-scroll text-xs shrink-0 no-print">
      {!singleObj ? (
        <div className="contents mobile-portrait:flex mobile-portrait:items-center mobile-portrait:justify-between mobile-portrait:w-full">
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="font-semibold text-slate-700">
              {selectedIds.length} objects selected
            </span>
            {groupSelectMode && (
              <button
                type="button"
                onClick={toggleGroupSelectMode}
                className="px-2 py-0.5 rounded bg-blue-50 border border-blue-300 text-blue-700 text-[11px] font-semibold hover:bg-blue-100 cursor-pointer"
              >
                Group Select ON · Done
              </button>
            )}
          </div>
          {actionsEl}
        </div>
      ) : singleObj.type === 'house' ? (
        (() => {
          const h = singleObj as HouseObject;
          return (
            <>
              <div className="contents mobile-portrait:flex mobile-portrait:items-center mobile-portrait:gap-1.5 mobile-portrait:w-full">
                <span className="font-semibold text-slate-600 whitespace-nowrap">House #</span>
                <NumberInput
                  value={h.houseNumber}
                  min={1}
                  max={99999}
                  widthClass="w-14 mobile-portrait:w-11"
                  onChange={(val) =>
                    updateObject(h.id, { houseNumber: Math.round(val) }, true)
                  }
                  className="font-mono font-semibold"
                />
                <select
                  value={h.status}
                  onChange={(e) => setHouseStatus(h.id, e.target.value as HouseStatus)}
                  className="px-1.5 mobile-portrait:px-1 py-0.5 border border-slate-300 rounded bg-white text-slate-800"
                >
                  <option value="normal">Normal</option>
                  <option value="refusal">Refusal</option>
                  <option value="locked">Locked</option>
                  <option value="cvs">CVS</option>
                </select>
                <div className="flex items-center gap-1 whitespace-nowrap text-slate-500">
                  <span className="mobile-portrait:hidden">Size</span>
                  <NumberInput
                    value={h.size}
                    min={14}
                    max={96}
                    step={2}
                    widthClass="w-11 mobile-portrait:w-9"
                    showSteppers
                    onChange={(val) => updateObject(h.id, { size: val }, false)}
                  />
                </div>
              </div>
              <div className="contents mobile-portrait:flex mobile-portrait:items-center mobile-portrait:justify-end mobile-portrait:w-full">
                {actionsEl}
              </div>
            </>
          );
        })()
      ) : singleObj.type === 'text' ? (
        (() => {
          const t = singleObj as TextObject;
          return (
            <>
              <div className="contents mobile-portrait:flex mobile-portrait:items-center mobile-portrait:gap-1 mobile-portrait:w-full">
                <button
                  onClick={() => setEditingTextId(t.id)}
                  className="flex items-center gap-1 px-2 mobile-portrait:px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                >
                  <Edit3 className="w-3 h-3" />
                  Edit
                </button>
                <NumberInput
                  value={t.fontSize}
                  min={8}
                  max={72}
                  step={1}
                  widthClass="w-11 mobile-portrait:w-8"
                  showSteppers
                  title="Font size"
                  onChange={(val) => updateObject(t.id, { fontSize: val }, true)}
                />
                <button
                  onClick={() =>
                    updateObject(
                      t.id,
                      {
                        fontStyle: t.fontStyle.includes('bold') ? 'normal' : 'bold',
                      },
                      true
                    )
                  }
                  className={`px-2 mobile-portrait:px-1.5 py-0.5 rounded font-bold border cursor-pointer ${
                    t.fontStyle.includes('bold')
                      ? 'bg-blue-50 border-blue-500 text-blue-700'
                      : 'border-slate-300 text-slate-700'
                  }`}
                >
                  B
                </button>
                <button
                  onClick={() => {
                    const curLang = t.language || (t.direction === 'rtl' ? 'ur' : 'en');
                    const nextLang: 'en' | 'ur' | 'sd' =
                      curLang === 'en' ? 'ur' : curLang === 'ur' ? 'sd' : 'en';
                    updateObject(
                      t.id,
                      {
                        language: nextLang,
                        direction: nextLang === 'en' ? 'ltr' : 'rtl',
                        align: nextLang === 'en' ? 'left' : 'right',
                        fontFamily: nextLang === 'en' ? LATIN_FONT : UPRIGHT_RTL_FONT,
                      },
                      true
                    );
                  }}
                  className="px-1.5 mobile-portrait:px-1 py-0.5 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  {(t.language || (t.direction === 'rtl' ? 'ur' : 'en')) === 'sd'
                    ? 'سنڌي'
                    : t.direction === 'rtl'
                      ? 'اردو'
                      : 'EN'}
                </button>
                <div className="flex items-center gap-[3px] mobile-portrait:gap-0.5 mobile-portrait:ml-auto">
                  <span className="text-[10px] font-semibold text-slate-500">BG</span>
                  <button
                    type="button"
                    onClick={() => updateObject(t.id, { showBackground: false }, true)}
                    className={`w-[15px] h-[15px] mobile-portrait:w-3.5 mobile-portrait:h-3.5 rounded-sm border overflow-hidden cursor-pointer shrink-0 ${
                      !t.showBackground
                        ? 'border-blue-600 ring-1 ring-blue-400'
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
                      t.showBackground && (t.backgroundColor || '#ffffff') === bg.value;
                    return (
                      <button
                        key={bg.value}
                        type="button"
                        onClick={() =>
                          updateObject(
                            t.id,
                            { showBackground: true, backgroundColor: bg.value },
                            true
                          )
                        }
                        className={`w-[15px] h-[15px] mobile-portrait:w-3.5 mobile-portrait:h-3.5 rounded-sm border cursor-pointer shrink-0 ${
                          active
                            ? 'border-blue-600 ring-1 ring-blue-400'
                            : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: bg.value }}
                        title={`BG: ${bg.label}`}
                      />
                    );
                  })}
                </div>
              </div>
              <div className="contents mobile-portrait:flex mobile-portrait:items-center mobile-portrait:justify-between mobile-portrait:gap-2 mobile-portrait:w-full">
                <div className="flex items-center gap-0.5 mobile-portrait:gap-1">
                  {MAP_SWATCHES.slice(0, 7).map((c) => (
                    <button
                      key={c}
                      onClick={() => updateObject(t.id, { fill: c }, true)}
                      className={`w-4 h-4 rounded-sm border cursor-pointer shrink-0 ${
                        t.fill === c
                          ? 'border-blue-600 ring-1 ring-blue-400'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                {actionsEl}
              </div>
            </>
          );
        })()
      ) : singleObj.type === 'line' ? (
        (() => {
          const l = singleObj as LineObject;
          return (
            <>
              <div className="contents mobile-portrait:flex mobile-portrait:items-center mobile-portrait:gap-1.5 mobile-portrait:w-full">
                <span className="font-semibold text-slate-600 whitespace-nowrap">Line</span>
                <NumberInput
                  value={l.strokeWidth}
                  min={1}
                  max={48}
                  step={0.5}
                  widthClass="w-11 mobile-portrait:w-9"
                  showSteppers
                  title="Thickness"
                  onChange={(val) => updateObject(l.id, { strokeWidth: val }, false)}
                />
                <select
                  value={l.lineStyle}
                  onChange={(e) =>
                    updateObject(l.id, { lineStyle: e.target.value as LineStyle }, true)
                  }
                  className="px-1.5 mobile-portrait:px-1 py-0.5 border border-slate-300 rounded bg-white text-slate-800"
                >
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
                  <option value="dotted">Dotted</option>
                </select>
                {l.lineKind !== 'double_arrow' && (
                  <>
                    <button
                      onClick={() => updateObject(l.id, { arrowStart: !l.arrowStart }, true)}
                      className={`px-1.5 mobile-portrait:px-1 py-0.5 rounded border cursor-pointer whitespace-nowrap ${
                        l.arrowStart
                          ? 'bg-blue-50 border-blue-500 text-blue-700'
                          : 'border-slate-300 text-slate-600'
                      }`}
                    >
                      ← Start
                    </button>
                    <button
                      onClick={() => updateObject(l.id, { arrowEnd: !l.arrowEnd }, true)}
                      className={`px-1.5 mobile-portrait:px-1 py-0.5 rounded border cursor-pointer whitespace-nowrap ${
                        l.arrowEnd
                          ? 'bg-blue-50 border-blue-500 text-blue-700'
                          : 'border-slate-300 text-slate-600'
                      }`}
                    >
                      End →
                    </button>
                  </>
                )}
                {!l.locked && (
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const pts = l.points;
                        const count = Math.floor(pts.length / 2);
                        if (count < 2) return;
                        // Split the longest segment at its midpoint
                        let bestIdx = 0;
                        let bestLen = -1;
                        const segs = l.closed ? count : count - 1;
                        for (let i = 0; i < segs; i += 1) {
                          const ni = (i + 1) % count;
                          const len = Math.hypot(
                            pts[ni * 2] - pts[i * 2],
                            pts[ni * 2 + 1] - pts[i * 2 + 1]
                          );
                          if (len > bestLen) {
                            bestLen = len;
                            bestIdx = i;
                          }
                        }
                        const ni = (bestIdx + 1) % count;
                        const mx = (pts[bestIdx * 2] + pts[ni * 2]) / 2;
                        const my = (pts[bestIdx * 2 + 1] + pts[ni * 2 + 1]) / 2;
                        const nextPts = [...pts];
                        nextPts.splice((bestIdx + 1) * 2, 0, mx, my);
                        updateObject(l.id, { points: nextPts }, true);
                      }}
                      className="px-1.5 py-0.5 rounded border border-blue-300 bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                      title="Add point on longest segment (or tap + on line)"
                    >
                      +Pt
                    </button>
                    <button
                      type="button"
                      disabled={l.points.length <= 4}
                      onClick={() => {
                        const pts = l.points;
                        if (pts.length <= 4) return;
                        // Remove the last interior point when >=3 points exist
                        const count = Math.floor(pts.length / 2);
                        const removeIdx = count >= 3 ? count - 2 : count - 1;
                        const nextPts = [...pts];
                        nextPts.splice(removeIdx * 2, 2);
                        updateObject(l.id, { points: nextPts }, true);
                      }}
                      className="px-1.5 py-0.5 rounded border border-slate-300 bg-white text-slate-700 font-semibold hover:bg-slate-50 disabled:opacity-35 disabled:pointer-events-none cursor-pointer whitespace-nowrap"
                      title="Remove a middle point (or double-tap any point)"
                    >
                      −Pt
                    </button>
                  </div>
                )}
              </div>
              <div className="contents mobile-portrait:flex mobile-portrait:items-center mobile-portrait:justify-between mobile-portrait:gap-2 mobile-portrait:w-full">
                <div className="flex items-center gap-0.5 mobile-portrait:gap-[3px]">
                  {MAP_SWATCHES.slice(0, 8).map((c) => (
                    <button
                      key={c}
                      onClick={() => updateObject(l.id, { stroke: c }, true)}
                      className={`w-4 h-4 rounded-sm border cursor-pointer shrink-0 ${
                        l.stroke === c
                          ? 'border-blue-600 ring-1 ring-blue-400'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                {actionsEl}
              </div>
            </>
          );
        })()
      ) : singleObj.type === 'symbol' ? (
        (() => {
          const s = singleObj as SymbolObject;
          return (
            <>
              <div className="contents mobile-portrait:flex mobile-portrait:items-center mobile-portrait:gap-1.5 mobile-portrait:w-full">
                <span className="font-semibold text-slate-600 capitalize whitespace-nowrap">
                  {s.symbolKind === 'transit_point'
                    ? 'Team #'
                    : s.symbolKind === 'aic_point'
                      ? 'AIC #'
                      : s.symbolKind.replace('_', ' ')}
                </span>
                <input
                  type="text"
                  autoCapitalize="words"
                  value={s.label || ''}
                  placeholder={
                    s.symbolKind === 'transit_point'
                      ? 'e.g. T-1, T-2'
                      : s.symbolKind === 'aic_point'
                        ? 'e.g. AIC-1, AIC-2'
                        : 'Label (optional)'
                  }
                  onFocus={(e) => {
                    if (
                      (s.symbolKind === 'transit_point' || s.symbolKind === 'aic_point') &&
                      !(s.label || '').trim()
                    ) {
                      const prefix = s.symbolKind === 'aic_point' ? 'AIC-' : 'T-';
                      updateObject(s.id, { label: prefix }, false);
                      const el = e.currentTarget;
                      window.requestAnimationFrame(() => {
                        el.setSelectionRange(prefix.length, prefix.length);
                      });
                    }
                  }}
                  onBlur={() => {
                    const bare = (s.label || '').trim();
                    if (
                      (s.symbolKind === 'transit_point' && bare === 'T-') ||
                      (s.symbolKind === 'aic_point' && bare === 'AIC-')
                    ) {
                      updateObject(s.id, { label: '' }, false);
                    }
                  }}
                  onChange={(e) => {
                    const target = e.currentTarget;
                    if ((e.nativeEvent as InputEvent).isComposing) {
                      updateObject(s.id, { label: target.value }, false);
                    } else {
                      applyCapitalizeWithCursor(target, target.value, (val) =>
                        updateObject(s.id, { label: val }, false)
                      );
                    }
                  }}
                  onCompositionEnd={(e) => {
                    const target = e.currentTarget;
                    applyCapitalizeWithCursor(target, target.value, (val) =>
                      updateObject(s.id, { label: val }, false)
                    );
                  }}
                  className="w-32 mobile-portrait:flex-1 mobile-portrait:min-w-0 px-2 py-0.5 border border-slate-300 rounded text-slate-900"
                />
                <div className="flex items-center gap-1 whitespace-nowrap text-slate-500">
                  <span className="mobile-portrait:hidden">Size</span>
                  <NumberInput
                    value={s.size}
                    min={14}
                    max={180}
                    step={2}
                    widthClass="w-12 mobile-portrait:w-10"
                    showSteppers
                    onChange={(val) => updateObject(s.id, { size: val }, false)}
                  />
                </div>
                {s.symbolKind === 'settlement' && (() => {
                  const summary = computeSettlementCounts(activePage);
                  const entry = summary.entries.find((e) => e.settlement.id === s.id);
                  const cnt = entry?.count ?? 0;
                  return (
                    <span className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-bold font-mono whitespace-nowrap shrink-0">
                      {cnt} {cnt === 1 ? 'house' : 'houses'}
                    </span>
                  );
                })()}
              </div>
              <div className="contents mobile-portrait:flex mobile-portrait:items-center mobile-portrait:justify-end mobile-portrait:w-full">
                {actionsEl}
              </div>
            </>
          );
        })()
      ) : (
        (() => {
          const sh = singleObj as ShapeObject;
          return (
            <>
              <div className="contents mobile-portrait:flex mobile-portrait:items-center mobile-portrait:gap-2 mobile-portrait:w-full">
                <span className="font-semibold text-slate-600 capitalize whitespace-nowrap">
                  {sh.shapeKind}
                </span>
                <label className="flex items-center gap-1.5 whitespace-nowrap text-slate-500">
                  Opacity
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={sh.opacity}
                    onChange={(e) =>
                      updateObject(sh.id, { opacity: Number(e.target.value) }, false)
                    }
                    className="w-20 mobile-portrait:w-28"
                  />
                </label>
              </div>
              <div className="contents mobile-portrait:flex mobile-portrait:items-center mobile-portrait:justify-between mobile-portrait:gap-1.5 mobile-portrait:w-full">
                <div className="flex items-center gap-0.5 mobile-portrait:gap-[3px]">
                  {MAP_SWATCHES.slice(0, 10).map((c) => (
                    <button
                      key={c}
                      onClick={() =>
                        updateObject(
                          sh.id,
                          { fill: c, stroke: deriveShapeStrokeColor(c) },
                          true
                        )
                      }
                      className={`w-4 h-4 mobile-portrait:w-[15px] mobile-portrait:h-[15px] rounded-sm border cursor-pointer shrink-0 ${
                        sh.fill === c
                          ? 'border-blue-600 ring-1 ring-blue-400'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                {actionsEl}
              </div>
            </>
          );
        })()
      )}
    </div>
  );
};

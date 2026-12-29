import React, { useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import {
  LEGEND_ITEMS,
  LINE_ORDER,
  LINE_PRESETS,
  SYMBOL_LIBRARY,
  getPageLegendItems,
} from '../../constants/template';
import { useEditorStore } from '../../store/useEditorStore';
import { LegendItem } from '../../types/map';
import { LinePreviewSvg, SymbolSvg } from '../symbols/SymbolSvg';

export const LegendReplaceModal: React.FC = () => {
  const project = useEditorStore((s) => s.project);
  const editingLegendSlot = useEditorStore((s) => s.editingLegendSlot);
  const setEditingLegendSlot = useEditorStore((s) => s.setEditingLegendSlot);
  const replaceLegendItem = useEditorStore((s) => s.replaceLegendItem);
  const resetLegendItems = useEditorStore((s) => s.resetLegendItems);
  const showToast = useEditorStore((s) => s.showToast);

  const [applyAllPages, setApplyAllPages] = useState(true);

  if (editingLegendSlot === null) return null;

  const activePage =
    project.pages.find((p) => p.id === project.activePageId) || project.pages[0];
  const currentItems = getPageLegendItems(activePage.legendItems);
  const currentItem = currentItems[editingLegendSlot];
  const defaultSlotItem = LEGEND_ITEMS[editingLegendSlot];

  if (!currentItem || !defaultSlotItem) return null;

  const usedSymbolKinds = new Set(
    currentItems
      .filter((it) => it.kind === 'symbol' && it.symbolKind)
      .map((it) => it.symbolKind!)
  );
  const usedLineKinds = new Set(
    currentItems
      .filter((it) => it.kind === 'line' && it.lineKind)
      .map((it) => it.lineKind!)
  );

  const availableSymbols = SYMBOL_LIBRARY.filter(
    (sym) => sym.kind !== 'compass' && !usedSymbolKinds.has(sym.kind)
  );
  const availableLines = LINE_ORDER.filter((lk) => !usedLineKinds.has(lk));

  const scope = applyAllPages ? 'all' : 'page';

  const isSlotCustomized =
    currentItem.kind !== defaultSlotItem.kind ||
    currentItem.symbolKind !== defaultSlotItem.symbolKind ||
    currentItem.lineKind !== defaultSlotItem.lineKind;

  const canRestoreOriginalSlot =
    isSlotCustomized &&
    (defaultSlotItem.kind === 'symbol'
      ? Boolean(
          defaultSlotItem.symbolKind &&
            !currentItems.some(
              (it, i) => i !== editingLegendSlot && it.symbolKind === defaultSlotItem.symbolKind
            )
        )
      : Boolean(
          defaultSlotItem.lineKind &&
            !currentItems.some(
              (it, i) => i !== editingLegendSlot && it.lineKind === defaultSlotItem.lineKind
            )
        ));

  const hasAnyCustomLegend = currentItems.some((it, idx) => {
    const def = LEGEND_ITEMS[idx];
    return (
      it.kind !== def.kind ||
      it.symbolKind !== def.symbolKind ||
      it.lineKind !== def.lineKind
    );
  });

  const handleSelectItem = (nextItem: LegendItem) => {
    replaceLegendItem(editingLegendSlot, nextItem, scope);
    showToast(`Legend updated: ${nextItem.label}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-3 sm:p-4 no-print"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setEditingLegendSlot(null);
      }}
    >
      <div className="w-full max-w-md bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header showing the tapped Legend slot */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-8 rounded-md bg-white border border-slate-200 flex items-center justify-center shrink-0">
              {currentItem.kind === 'symbol' && currentItem.symbolKind ? (
                <SymbolSvg kind={currentItem.symbolKind} size={22} />
              ) : currentItem.lineKind ? (
                <LinePreviewSvg kind={currentItem.lineKind} width={30} />
              ) : null}
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Replace Legend Row
              </div>
              <div className="text-sm font-bold text-slate-900 truncate">
                {currentItem.label}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEditingLegendSlot(null)}
            className="p-1.5 rounded-md hover:bg-slate-200/70 text-slate-500 cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable available Symbols & Lines */}
        <div className="p-3.5 overflow-y-auto space-y-4">
          <div>
            <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wide mb-2">
              Available Symbols ({availableSymbols.length})
            </div>
            {availableSymbols.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {availableSymbols.map((sym) => (
                  <button
                    key={sym.kind}
                    type="button"
                    onClick={() =>
                      handleSelectItem({
                        id: sym.kind,
                        label: sym.label,
                        kind: 'symbol',
                        symbolKind: sym.kind,
                      })
                    }
                    className="flex flex-col items-center justify-center gap-1.5 p-2 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-500 active:bg-blue-100 transition-colors cursor-pointer"
                  >
                    <SymbolSvg kind={sym.kind} size={24} />
                    <span className="text-[11px] font-semibold text-slate-800 text-center leading-tight line-clamp-2">
                      {sym.label}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3 text-center">
                All symbols are already shown in the Legend.
              </div>
            )}
          </div>

          {availableLines.length > 0 && (
            <div className="pt-2 border-t border-slate-100">
              <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wide mb-2">
                Available Lines ({availableLines.length})
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {availableLines.map((lk) => {
                  const preset = LINE_PRESETS[lk];
                  return (
                    <button
                      key={lk}
                      type="button"
                      onClick={() =>
                        handleSelectItem({
                          id: lk,
                          label: preset.label,
                          kind: 'line',
                          lineKind: lk,
                        })
                      }
                      className="flex flex-col items-center justify-center gap-1.5 p-2 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-500 active:bg-blue-100 transition-colors cursor-pointer"
                    >
                      <LinePreviewSvg kind={lk} width={44} />
                      <span className="text-[11px] font-semibold text-slate-800 text-center leading-tight">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-3.5 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={applyAllPages}
              onChange={(e) => setApplyAllPages(e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>All pages</span>
          </label>

          <div className="flex items-center gap-1.5 ml-auto">
            {canRestoreOriginalSlot && (
              <button
                type="button"
                onClick={() => handleSelectItem(defaultSlotItem)}
                className="px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
              >
                Restore ({defaultSlotItem.label})
              </button>
            )}
            {hasAnyCustomLegend && (
              <button
                type="button"
                onClick={() => {
                  resetLegendItems(scope);
                  showToast('Legend reset to default');
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset All
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditingLegendSlot(null)}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

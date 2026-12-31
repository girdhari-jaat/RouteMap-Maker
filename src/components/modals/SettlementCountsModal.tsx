import React, { useEffect, useMemo } from 'react';
import { Home, MapPin, X } from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';
import { computeSettlementCounts, formatHouseRanges } from '../../utils/mapTools';

interface SettlementCountsModalProps {
  open: boolean;
  onClose: () => void;
}

export const SettlementCountsModal: React.FC<SettlementCountsModalProps> = ({
  open,
  onClose,
}) => {
  const project = useEditorStore((s) => s.project);
  const showSettlementCountsOnMap = useEditorStore(
    (s) => s.showSettlementCountsOnMap
  );
  const toggleShowSettlementCountsOnMap = useEditorStore(
    (s) => s.toggleShowSettlementCountsOnMap
  );

  const activePage = useMemo(
    () => project.pages.find((p) => p.id === project.activePageId) || project.pages[0],
    [project.pages, project.activePageId]
  );

  const summary = useMemo(
    () => computeSettlementCounts(activePage),
    [activePage]
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="w-4 h-4 text-blue-700 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 truncate">
                Settlement House Counts
              </h2>
              <p className="text-[11px] text-slate-500 truncate">
                {activePage.name} · {summary.totalHouses} total house
                {summary.totalHouses === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-md flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toggle */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-700 font-medium">
            Show counts next to Settlement labels
          </div>
          <button
            type="button"
            onClick={toggleShowSettlementCountsOnMap}
            role="switch"
            aria-checked={showSettlementCountsOnMap}
            className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer shrink-0 ${
              showSettlementCountsOnMap ? 'bg-blue-700' : 'bg-slate-300'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                showSettlementCountsOnMap ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto editor-scroll space-y-2.5">
          {summary.entries.length === 0 ? (
            <div className="text-center py-6 space-y-1.5">
              <Home className="w-7 h-7 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold text-slate-700">
                No Settlement symbol on {activePage.name}
              </p>
              <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                Place one or more Settlement symbols from the Symbols tool to
                automatically group and count nearby houses.
              </p>
              {summary.unassignedCount > 0 && (
                <p className="text-xs font-mono font-semibold text-slate-600 pt-1">
                  Unassigned houses: {summary.unassignedCount}
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {summary.entries.map((entry) => (
                  <div
                    key={entry.settlement.id}
                    className="px-3 py-2.5 flex items-start justify-between gap-3 bg-white"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {entry.name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5 truncate">
                        Houses: {formatHouseRanges(entry.houseNumbers)}
                      </div>
                    </div>
                    <div className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold font-mono tabular-nums shrink-0">
                      {entry.count}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between px-1 pt-1 text-xs font-bold text-slate-700">
                <span>Total Houses</span>
                <span className="font-mono tabular-nums">{summary.totalHouses}</span>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-xs font-semibold text-white cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

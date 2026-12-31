import React, { useEffect } from 'react';
import { AlertCircle, AlertTriangle, X } from 'lucide-react';
import { ValidationIssue } from '../../utils/mapTools';

interface ExportValidationModalProps {
  open: boolean;
  exportLabel: string;
  issues: ValidationIssue[];
  onCancel: () => void;
  onExportAnyway: () => void;
}

export const ExportValidationModal: React.FC<ExportValidationModalProps> = ({
  open,
  exportLabel,
  issues,
  onCancel,
  onExportAnyway,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.length - errorCount;

  // Group issues by page name while preserving order
  const groups = new Map<string, ValidationIssue[]>();
  for (const issue of issues) {
    const list = groups.get(issue.pageName) || [];
    list.push(issue);
    groups.set(issue.pageName, list);
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 no-print"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {errorCount > 0 ? (
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
            )}
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 truncate">
                Pre-Export Check ({exportLabel})
              </h2>
              <p className="text-[11px] text-slate-500">
                {errorCount > 0 ? `${errorCount} error${errorCount > 1 ? 's' : ''}` : ''}
                {errorCount > 0 && warningCount > 0 ? ' · ' : ''}
                {warningCount > 0
                  ? `${warningCount} warning${warningCount > 1 ? 's' : ''}`
                  : ''}
                {' '}found before exporting
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="w-7 h-7 rounded-md flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto editor-scroll space-y-3">
          {Array.from(groups.entries()).map(([pageName, pageIssues]) => (
            <div key={pageName} className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {pageName}
              </div>
              <div className="space-y-1.5">
                {pageIssues.map((issue) => (
                  <div
                    key={issue.id}
                    className={`flex items-start gap-2 px-3 py-2 rounded-lg border text-xs ${
                      issue.severity === 'error'
                        ? 'bg-red-50 border-red-200 text-red-800'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}
                  >
                    {issue.severity === 'error' ? (
                      <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <span className="leading-snug">{issue.message}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onExportAnyway}
            className="px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-xs font-semibold text-white cursor-pointer"
          >
            Export Anyway
          </button>
        </div>
      </div>
    </div>
  );
};

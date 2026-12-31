import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { DIRECTION_OPTIONS } from '../../constants/template';
import { TemplateFields } from '../../types/map';
import {
  countHouses,
  countSchoolsAndMadarsas,
  useEditorStore,
} from '../../store/useEditorStore';
import { applyCapitalizeWithCursor } from '../../utils/text';

interface TemplateEditModalProps {
  open: boolean;
  onClose: () => void;
}

export const TemplateEditModal: React.FC<TemplateEditModalProps> = ({
  open,
  onClose,
}) => {
  const project = useEditorStore((s) => s.project);
  const updateTemplateField = useEditorStore((s) => s.updateTemplateField);
  const fieldsContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
    e.preventDefault();
    const container = fieldsContainerRef.current;
    if (!container) return;
    const inputs = Array.from(
      container.querySelectorAll<HTMLInputElement>('input:not([disabled])')
    );
    const idx = inputs.indexOf(e.currentTarget);
    if (idx >= 0 && idx < inputs.length - 1) {
      const next = inputs[idx + 1];
      next.focus();
      next.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } else {
      onClose();
    }
  };

  const page =
    project.pages.find((p) => p.id === project.activePageId) || project.pages[0];
  const autoCount = countHouses(page);
  const autoSchMCount = countSchoolsAndMadarsas(page);
  const autoCvsLabel = (page.fields.endHouseLabel || '').trim();
  const currentDirection = page.fields.direction || 'N';

  const fields: Array<{
    key: keyof Omit<TemplateFields, 'direction'>;
    label: string;
    placeholder: string;
    shared?: boolean;
    numeric?: boolean;
  }> = [
    { key: 'villageName', label: 'Village Name', placeholder: 'e.g. Kharoro Charan', shared: true },
    { key: 'uc', label: 'U.C (Union Council)', placeholder: 'e.g. Kharoro Charan', shared: true },
    { key: 'teamNo', label: 'Team No', placeholder: 'e.g. 04', shared: true, numeric: true },
    { key: 'dayNo', label: 'Day No', placeholder: 'e.g. 1', numeric: true },
    {
      key: 'housesOverride',
      label: `Houses # (Auto: ${autoCount})`,
      placeholder: `Leave blank for auto (${autoCount})`,
      numeric: true,
    },
    {
      key: 'schM',
      label: `Sch:/M # (Auto: ${autoSchMCount})`,
      placeholder: `Leave blank for auto (${autoSchMCount})`,
      numeric: true,
    },
    { key: 'firstHouseLabel', label: '1st House Label', placeholder: 'Starting house name' },
    { key: 'endHouseLabel', label: 'End House Label', placeholder: 'Ending house name' },
    {
      key: 'cvsLabel',
      label: autoCvsLabel
        ? `CVS (Auto: ${autoCvsLabel})`
        : 'CVS (Community Vaccine Site)',
      placeholder: autoCvsLabel
        ? `Leave blank for End House (${autoCvsLabel})`
        : 'CVS household name (blank = End House)',
    },
  ];

  const renderFieldInput = (f: (typeof fields)[number], extraClass = '') => (
    <label
      key={f.key}
      className={`flex flex-col gap-1 ${
        f.key === 'villageName' ||
        f.key === 'firstHouseLabel' ||
        f.key === 'endHouseLabel' ||
        f.key === 'cvsLabel'
          ? 'sm:col-span-2'
          : ''
      } ${extraClass}`}
    >
      <span className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
        <span>{f.label}</span>
        {f.shared && (
          <span className="text-[10px] font-medium text-blue-600">All pages</span>
        )}
      </span>
      <input
        type="text"
        inputMode={f.numeric ? 'numeric' : 'text'}
        pattern={f.numeric ? '[0-9]*' : undefined}
        enterKeyHint={f.key === 'cvsLabel' ? 'done' : 'next'}
        autoCapitalize={f.numeric ? 'none' : 'words'}
        value={page.fields[f.key] || ''}
        placeholder={f.placeholder}
        onKeyDown={handleInputKeyDown}
        onChange={(e) => {
          const target = e.currentTarget;
          const scope = f.shared ? 'all' : 'page';
          if (f.numeric) {
            updateTemplateField(f.key, target.value.replace(/\D+/g, ''), scope);
            return;
          }
          if ((e.nativeEvent as InputEvent).isComposing) {
            updateTemplateField(f.key, target.value, scope);
          } else {
            applyCapitalizeWithCursor(target, target.value, (val) =>
              updateTemplateField(f.key, val, scope)
            );
          }
        }}
        onCompositionEnd={(e) => {
          if (f.numeric) return;
          const target = e.currentTarget;
          const scope = f.shared ? 'all' : 'page';
          applyCapitalizeWithCursor(target, target.value, (val) =>
            updateTemplateField(f.key, val, scope)
          );
        }}
        className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 text-slate-900"
      />
    </label>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 no-print">
      <div className="w-full max-w-md bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <h2 className="text-sm font-bold text-slate-900">
            Page Info — {page.name}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          ref={fieldsContainerRef}
          className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[70vh] overflow-y-auto"
        >
          {renderFieldInput(fields[0])}
          {renderFieldInput(fields[1])}

          {/* AIC Number + Area In-Charge Name on same row */}
          <div className="flex flex-col gap-1 sm:col-span-2">
            <span className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
              <span>AIC (Number &amp; Area In-Charge Name)</span>
              <span className="text-[10px] font-medium text-blue-600">All pages</span>
            </span>
            <div className="flex items-center gap-2">
              <div className="flex items-center border border-slate-300 rounded-md overflow-hidden focus-within:border-blue-600 shrink-0 bg-white">
                <span className="px-2 py-1.5 text-xs font-semibold text-slate-600 bg-slate-50 border-r border-slate-200 select-none">
                  AIC-
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  enterKeyHint="next"
                  value={page.fields.aicNo || ''}
                  placeholder="2"
                  onKeyDown={handleInputKeyDown}
                  onChange={(e) =>
                    updateTemplateField(
                      'aicNo',
                      e.currentTarget.value.replace(/^[-:\s]+/, ''),
                      'all'
                    )
                  }
                  className="w-14 px-2 py-1.5 text-xs text-slate-900 font-semibold outline-none"
                />
              </div>
              <input
                type="text"
                enterKeyHint="next"
                autoCapitalize="words"
                value={page.fields.aic || ''}
                placeholder="e.g. Girdhari Lal"
                onKeyDown={handleInputKeyDown}
                onChange={(e) => {
                  const target = e.currentTarget;
                  if ((e.nativeEvent as InputEvent).isComposing) {
                    updateTemplateField('aic', target.value, 'all');
                  } else {
                    applyCapitalizeWithCursor(target, target.value, (val) =>
                      updateTemplateField('aic', val, 'all')
                    );
                  }
                }}
                onCompositionEnd={(e) => {
                  const target = e.currentTarget;
                  applyCapitalizeWithCursor(target, target.value, (val) =>
                    updateTemplateField('aic', val, 'all')
                  );
                }}
                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 text-slate-900"
              />
            </div>
          </div>

          {fields.slice(2).map((f) => renderFieldInput(f))}

          <div className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-[11px] font-semibold text-slate-600">
              Top Corner Direction
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {DIRECTION_OPTIONS.map((opt) => {
                const active = currentDirection === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateTemplateField('direction', opt.value)}
                    className={`py-1.5 px-2 rounded-md border text-xs font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#24457c] border-[#1d3c78] text-white'
                        : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-blue-50 hover:border-blue-400'
                    }`}
                  >
                    {opt.label} ({opt.value})
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

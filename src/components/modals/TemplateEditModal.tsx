import React from 'react';
import { X } from 'lucide-react';
import { DIRECTION_OPTIONS } from '../../constants/template';
import { TemplateFields } from '../../types/map';
import { countHouses, useEditorStore } from '../../store/useEditorStore';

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

  if (!open) return null;

  const page =
    project.pages.find((p) => p.id === project.activePageId) || project.pages[0];
  const autoCount = countHouses(page);
  const currentDirection = page.fields.direction || 'N';

  const fields: Array<{
    key: keyof Omit<TemplateFields, 'direction'>;
    label: string;
    placeholder: string;
    shared?: boolean;
  }> = [
    { key: 'villageName', label: 'Village Name', placeholder: 'e.g. Kharoro Charan', shared: true },
    { key: 'uc', label: 'U.C (Union Council)', placeholder: 'e.g. Kharoro Charan', shared: true },
    { key: 'aic', label: 'AIC', placeholder: 'Area In-Charge', shared: true },
    { key: 'teamNo', label: 'Team No', placeholder: 'e.g. 04', shared: true },
    { key: 'dayNo', label: 'Day No', placeholder: 'e.g. 1' },
    {
      key: 'housesOverride',
      label: `Houses # (Auto: ${autoCount})`,
      placeholder: `Leave blank for auto (${autoCount})`,
    },
    { key: 'schM', label: 'Sch:/M #', placeholder: 'Schools / Madaris' },
    { key: 'firstHouseLabel', label: '1st House Label', placeholder: 'Starting house name' },
    { key: 'endHouseLabel', label: 'End House Label', placeholder: 'Ending house name' },
    { key: 'cvsLabel', label: 'CVS (Community Vaccine Site)', placeholder: 'CVS household name' },
  ];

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

        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[70vh] overflow-y-auto">
          {fields.map((f) => (
            <label
              key={f.key}
              className={`flex flex-col gap-1 ${
                f.key === 'villageName' ||
                f.key === 'firstHouseLabel' ||
                f.key === 'endHouseLabel' ||
                f.key === 'cvsLabel'
                  ? 'sm:col-span-2'
                  : ''
              }`}
            >
              <span className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
                <span>{f.label}</span>
                {f.shared && (
                  <span className="text-[10px] font-medium text-blue-600">
                    All pages
                  </span>
                )}
              </span>
              <input
                type="text"
                value={page.fields[f.key] || ''}
                placeholder={f.placeholder}
                onChange={(e) =>
                  updateTemplateField(
                    f.key,
                    e.target.value,
                    f.shared ? 'all' : 'page'
                  )
                }
                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 text-slate-900"
              />
            </label>
          ))}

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

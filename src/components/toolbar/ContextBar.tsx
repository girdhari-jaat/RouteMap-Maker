import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  Lock,
  Trash2,
  Unlock,
} from 'lucide-react';
import { MAP_SWATCHES } from '../../constants/template';
import {
  HouseObject,
  HouseStatus,
  LineObject,
  LineStyle,
  ShapeObject,
  SymbolObject,
  TextObject,
} from '../../types/map';
import { useEditorStore } from '../../store/useEditorStore';
import { NumberInput } from '../common/NumberInput';

export const ContextBar: React.FC = () => {
  const project = useEditorStore((s) => s.project);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const updateObject = useEditorStore((s) => s.updateObject);
  const setHouseStatus = useEditorStore((s) => s.setHouseStatus);
  const setEditingTextId = useEditorStore((s) => s.setEditingTextId);
  const bringForward = useEditorStore((s) => s.bringForward);
  const sendBackward = useEditorStore((s) => s.sendBackward);
  const toggleObjectLock = useEditorStore((s) => s.toggleObjectLock);
  const duplicateSelected = useEditorStore((s) => s.duplicateSelected);
  const deleteSelected = useEditorStore((s) => s.deleteSelected);

  if (selectedIds.length === 0) return null;

  const activePage =
    project.pages.find((p) => p.id === project.activePageId) || project.pages[0];
  const singleObj =
    selectedIds.length === 1
      ? activePage.objects.find((o) => o.id === selectedIds[0]) || null
      : null;

  const btnCls =
    'flex items-center justify-center w-7 h-7 rounded hover:bg-slate-100 text-slate-700 cursor-pointer shrink-0';

  return (
    <div className="min-h-[38px] bg-white border-b border-slate-200 px-2.5 py-1 flex items-center gap-2 overflow-x-auto editor-scroll text-xs shrink-0 no-print">
      {!singleObj ? (
        <span className="font-semibold text-slate-700 whitespace-nowrap">
          {selectedIds.length} objects selected
        </span>
      ) : singleObj.type === 'house' ? (
        (() => {
          const h = singleObj as HouseObject;
          return (
            <>
              <span className="font-semibold text-slate-600 whitespace-nowrap">House #</span>
              <NumberInput
                value={h.houseNumber}
                min={1}
                max={99999}
                widthClass="w-14"
                onChange={(val) =>
                  updateObject(h.id, { houseNumber: Math.round(val) }, true)
                }
                className="font-mono font-semibold"
              />
              <select
                value={h.status}
                onChange={(e) => setHouseStatus(h.id, e.target.value as HouseStatus)}
                className="px-1.5 py-0.5 border border-slate-300 rounded bg-white text-slate-800"
              >
                <option value="normal">Normal</option>
                <option value="start">Start House</option>
                <option value="end">End House</option>
                <option value="refusal">Refusal</option>
                <option value="locked">Locked</option>
                <option value="cvs">CVS</option>
              </select>
              <div className="flex items-center gap-1 whitespace-nowrap text-slate-500">
                <span>Size</span>
                <NumberInput
                  value={h.size}
                  min={14}
                  max={96}
                  step={2}
                  widthClass="w-11"
                  showSteppers
                  onChange={(val) => updateObject(h.id, { size: val }, false)}
                />
              </div>
            </>
          );
        })()
      ) : singleObj.type === 'text' ? (
        (() => {
          const t = singleObj as TextObject;
          return (
            <>
              <button
                onClick={() => setEditingTextId(t.id)}
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100 cursor-pointer whitespace-nowrap"
              >
                <Edit3 className="w-3 h-3" />
                Edit
              </button>
              <NumberInput
                value={t.fontSize}
                min={8}
                max={72}
                step={1}
                widthClass="w-11"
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
                className={`px-2 py-0.5 rounded font-bold border cursor-pointer ${
                  t.fontStyle.includes('bold')
                    ? 'bg-blue-50 border-blue-500 text-blue-700'
                    : 'border-slate-300 text-slate-700'
                }`}
              >
                B
              </button>
              <button
                onClick={() =>
                  updateObject(
                    t.id,
                    {
                      direction: t.direction === 'rtl' ? 'ltr' : 'rtl',
                      fontFamily:
                        t.direction === 'rtl'
                          ? '"DM Sans", sans-serif'
                          : '"Noto Nastaliq Urdu", "Noto Sans Arabic", serif',
                    },
                    true
                  )
                }
                className="px-2 py-0.5 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                {t.direction === 'rtl' ? 'اردو' : 'EN'}
              </button>
              <button
                onClick={() =>
                  updateObject(t.id, { showBackground: !t.showBackground }, true)
                }
                className={`px-2 py-0.5 rounded border cursor-pointer whitespace-nowrap ${
                  t.showBackground
                    ? 'bg-blue-50 border-blue-500 text-blue-700'
                    : 'border-slate-300 text-slate-700'
                }`}
              >
                BG
              </button>
              <div className="flex items-center gap-0.5">
                {MAP_SWATCHES.slice(0, 7).map((c) => (
                  <button
                    key={c}
                    onClick={() => updateObject(t.id, { fill: c }, true)}
                    className="w-4 h-4 rounded-sm border border-slate-300 cursor-pointer shrink-0"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </>
          );
        })()
      ) : singleObj.type === 'line' ? (
        (() => {
          const l = singleObj as LineObject;
          return (
            <>
              <span className="font-semibold text-slate-600 whitespace-nowrap">Line</span>
              <NumberInput
                value={l.strokeWidth}
                min={1}
                max={24}
                step={0.5}
                widthClass="w-11"
                showSteppers
                title="Thickness"
                onChange={(val) => updateObject(l.id, { strokeWidth: val }, false)}
              />
              <select
                value={l.lineStyle}
                onChange={(e) =>
                  updateObject(l.id, { lineStyle: e.target.value as LineStyle }, true)
                }
                className="px-1.5 py-0.5 border border-slate-300 rounded bg-white text-slate-800"
              >
                <option value="solid">Solid</option>
                <option value="dashed">Dashed</option>
                <option value="dotted">Dotted</option>
              </select>
              <button
                onClick={() => updateObject(l.id, { arrowStart: !l.arrowStart }, true)}
                className={`px-1.5 py-0.5 rounded border cursor-pointer whitespace-nowrap ${
                  l.arrowStart
                    ? 'bg-blue-50 border-blue-500 text-blue-700'
                    : 'border-slate-300 text-slate-600'
                }`}
              >
                ← Start
              </button>
              <button
                onClick={() => updateObject(l.id, { arrowEnd: !l.arrowEnd }, true)}
                className={`px-1.5 py-0.5 rounded border cursor-pointer whitespace-nowrap ${
                  l.arrowEnd
                    ? 'bg-blue-50 border-blue-500 text-blue-700'
                    : 'border-slate-300 text-slate-600'
                }`}
              >
                End →
              </button>
              <div className="flex items-center gap-0.5">
                {MAP_SWATCHES.slice(0, 8).map((c) => (
                  <button
                    key={c}
                    onClick={() => updateObject(l.id, { stroke: c }, true)}
                    className="w-4 h-4 rounded-sm border border-slate-300 cursor-pointer shrink-0"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </>
          );
        })()
      ) : singleObj.type === 'symbol' ? (
        (() => {
          const s = singleObj as SymbolObject;
          return (
            <>
              <span className="font-semibold text-slate-600 capitalize whitespace-nowrap">
                {s.symbolKind.replace('_', ' ')}
              </span>
              <input
                type="text"
                value={s.label || ''}
                placeholder="Label (optional)"
                onChange={(e) => updateObject(s.id, { label: e.target.value }, false)}
                className="w-32 px-2 py-0.5 border border-slate-300 rounded text-slate-900"
              />
              <div className="flex items-center gap-1 whitespace-nowrap text-slate-500">
                <span>Size</span>
                <NumberInput
                  value={s.size}
                  min={14}
                  max={180}
                  step={2}
                  widthClass="w-12"
                  showSteppers
                  onChange={(val) => updateObject(s.id, { size: val }, false)}
                />
              </div>
            </>
          );
        })()
      ) : (
        (() => {
          const sh = singleObj as ShapeObject;
          return (
            <>
              <span className="font-semibold text-slate-600 capitalize whitespace-nowrap">
                {sh.shapeKind}
              </span>
              <label className="flex items-center gap-1 whitespace-nowrap text-slate-500">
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
                  className="w-20"
                />
              </label>
              <div className="flex items-center gap-0.5">
                {MAP_SWATCHES.slice(0, 10).map((c) => (
                  <button
                    key={c}
                    onClick={() => updateObject(sh.id, { fill: c }, true)}
                    className="w-4 h-4 rounded-sm border border-slate-300 cursor-pointer shrink-0"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </>
          );
        })()
      )}

      <div className="w-px h-5 bg-slate-200 mx-0.5 shrink-0" />

      {/* Common object actions */}
      <div className="flex items-center gap-0.5 shrink-0">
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
          className="flex items-center justify-center w-7 h-7 rounded hover:bg-red-50 text-red-600 cursor-pointer shrink-0"
          title="Delete"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

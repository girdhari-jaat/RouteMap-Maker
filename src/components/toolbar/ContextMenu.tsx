import React, { useEffect, useRef } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ClipboardCopy,
  Copy,
  Edit3,
  Lock,
  Trash2,
  Unlock,
} from 'lucide-react';
import { HouseStatus } from '../../types/map';
import { useEditorStore } from '../../store/useEditorStore';

const HOUSE_STATUSES: Array<{ status: HouseStatus; label: string; color: string }> = [
  { status: 'normal', label: 'Normal House', color: '#b87344' },
  { status: 'start', label: 'Start House', color: '#1129c6' },
  { status: 'end', label: 'End House', color: '#dc1e1e' },
  { status: 'refusal', label: 'Refusal', color: '#dc2626' },
  { status: 'locked', label: 'Locked', color: '#6b7280' },
  { status: 'cvs', label: 'CVS', color: '#7f4ca5' },
];

export const ContextMenu: React.FC = () => {
  const menuRef = useRef<HTMLDivElement>(null);
  const contextMenu = useEditorStore((s) => s.contextMenu);
  const project = useEditorStore((s) => s.project);
  const closeContextMenu = useEditorStore((s) => s.closeContextMenu);
  const setHouseStatus = useEditorStore((s) => s.setHouseStatus);
  const setEditingTextId = useEditorStore((s) => s.setEditingTextId);
  const duplicateById = useEditorStore((s) => s.duplicateById);
  const copySelected = useEditorStore((s) => s.copySelected);
  const deleteById = useEditorStore((s) => s.deleteById);
  const bringForward = useEditorStore((s) => s.bringForward);
  const sendBackward = useEditorStore((s) => s.sendBackward);
  const toggleObjectLock = useEditorStore((s) => s.toggleObjectLock);

  useEffect(() => {
    if (!contextMenu.visible) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        closeContextMenu();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeContextMenu();
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('touchstart', onDown, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('touchstart', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [contextMenu.visible, closeContextMenu]);

  if (!contextMenu.visible || !contextMenu.targetId) return null;

  const page =
    project.pages.find((p) => p.id === project.activePageId) || project.pages[0];
  const obj = page.objects.find((o) => o.id === contextMenu.targetId);
  if (!obj) return null;

  const left = Math.min(contextMenu.screenX, window.innerWidth - 210);
  const top = Math.min(contextMenu.screenY, window.innerHeight - 320);

  return (
    <div
      ref={menuRef}
      style={{ left: Math.max(8, left), top: Math.max(8, top) }}
      className="fixed z-50 w-48 max-h-[calc(100dvh-16px)] overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-2xl py-1 text-xs no-print"
    >
      {obj.type === 'house' && (
        <>
          <div className="px-3 py-1 text-[10px] font-semibold text-slate-400">
            House #{obj.houseNumber} Status
          </div>
          {HOUSE_STATUSES.map((st) => (
            <button
              key={st.status}
              onClick={() => {
                setHouseStatus(obj.id, st.status);
                closeContextMenu();
              }}
              className={`w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-50 cursor-pointer ${
                obj.status === st.status ? 'font-bold text-slate-900 bg-slate-50' : 'text-slate-700'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: st.color }}
              />
              {st.label}
            </button>
          ))}
          <div className="my-1 border-t border-slate-100" />
        </>
      )}

      {obj.type === 'line' && obj.lineKind === 'footprint' && (
        <>
          <div className="px-3 py-1 text-[10px] font-semibold text-blue-700">
            FootPrint Arrow
          </div>
          <div className="my-0.5 border-t border-slate-100" />
        </>
      )}

      {obj.type === 'text' && (
        <button
          onClick={() => {
            setEditingTextId(obj.id);
            closeContextMenu();
          }}
          className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-50 text-slate-700 cursor-pointer"
        >
          <Edit3 className="w-3.5 h-3.5" />
          Edit Text
        </button>
      )}

      <button
        onClick={() => {
          copySelected();
          closeContextMenu();
        }}
        className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-50 text-slate-700 cursor-pointer"
      >
        <ClipboardCopy className="w-3.5 h-3.5" />
        Copy
      </button>
      <button
        onClick={() => {
          duplicateById(obj.id);
          closeContextMenu();
        }}
        className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-50 text-slate-700 cursor-pointer"
      >
        <Copy className="w-3.5 h-3.5" />
        Duplicate
      </button>
      <button
        onClick={() => {
          bringForward(obj.id);
          closeContextMenu();
        }}
        className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-50 text-slate-700 cursor-pointer"
      >
        <ArrowUp className="w-3.5 h-3.5" />
        Bring Forward
      </button>
      <button
        onClick={() => {
          sendBackward(obj.id);
          closeContextMenu();
        }}
        className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-50 text-slate-700 cursor-pointer"
      >
        <ArrowDown className="w-3.5 h-3.5" />
        Send Backward
      </button>
      <button
        onClick={() => {
          toggleObjectLock(obj.id);
          closeContextMenu();
        }}
        className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-50 text-slate-700 cursor-pointer"
      >
        {obj.locked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
        {obj.locked ? 'Unlock' : 'Lock'}
      </button>
      <div className="my-1 border-t border-slate-100" />
      <button
        onClick={() => {
          deleteById(obj.id);
          closeContextMenu();
        }}
        className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-red-50 text-red-600 cursor-pointer"
      >
        <Trash2 className="w-3.5 h-3.5" />
        {obj.type === 'line' && obj.lineKind === 'footprint' ? 'Delete FootPrint' : 'Delete'}
      </button>
    </div>
  );
};

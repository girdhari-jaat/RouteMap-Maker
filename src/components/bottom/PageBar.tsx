import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Plus,
  Trash2,
} from 'lucide-react';
import { countHouses, useEditorStore } from '../../store/useEditorStore';

export const PageBar: React.FC = () => {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const project = useEditorStore((s) => s.project);
  const lastSavedAt = useEditorStore((s) => s.lastSavedAt);
  const saving = useEditorStore((s) => s.saving);
  const setActivePage = useEditorStore((s) => s.setActivePage);
  const addPage = useEditorStore((s) => s.addPage);
  const renamePage = useEditorStore((s) => s.renamePage);
  const duplicatePage = useEditorStore((s) => s.duplicatePage);
  const deletePage = useEditorStore((s) => s.deletePage);

  const activeIdx = project.pages.findIndex((p) => p.id === project.activePageId);
  const activePage = project.pages[activeIdx] || project.pages[0];
  const activeHouseCount = countHouses(activePage);

  const goPrev = () => {
    if (activeIdx > 0) setActivePage(project.pages[activeIdx - 1].id);
  };
  const goNext = () => {
    if (activeIdx < project.pages.length - 1) {
      setActivePage(project.pages[activeIdx + 1].id);
    }
  };

  const commitRename = () => {
    if (renamingId && renameDraft.trim()) {
      renamePage(renamingId, renameDraft);
    }
    setRenamingId(null);
  };

  return (
    <footer className="min-h-[42px] bg-slate-50 border-t border-slate-200 px-2 pb-[env(safe-area-inset-bottom,0px)] flex items-center justify-between gap-2 shrink-0 z-20 relative no-print">
      <div className="flex items-center gap-1 min-w-0 overflow-x-auto editor-scroll">
        <button
          onClick={goPrev}
          disabled={activeIdx <= 0}
          className="flex items-center justify-center w-7 h-7 rounded hover:bg-slate-200 text-slate-600 disabled:opacity-35 cursor-pointer shrink-0"
          title="Previous Page"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          onClick={goNext}
          disabled={activeIdx >= project.pages.length - 1}
          className="flex items-center justify-center w-7 h-7 rounded hover:bg-slate-200 text-slate-600 disabled:opacity-35 cursor-pointer shrink-0"
          title="Next Page"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <button
          onClick={addPage}
          className="flex items-center justify-center w-7 h-7 rounded bg-white border border-slate-300 hover:bg-blue-50 hover:border-blue-400 text-slate-700 cursor-pointer shrink-0"
          title="Add New Day Page"
        >
          <Plus className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1 ml-1">
          {project.pages.map((page) => {
            const isActive = page.id === project.activePageId;
            return (
              <div
                key={page.id}
                onClick={() => setActivePage(page.id)}
                onDoubleClick={() => {
                  setRenamingId(page.id);
                  setRenameDraft(page.name);
                }}
                className={`group flex items-center gap-1 px-2.5 h-7 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 border ${
                  isActive
                    ? 'bg-white border-blue-600 text-blue-800 shadow-sm'
                    : 'bg-transparent border-transparent text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {renamingId === page.id ? (
                  <input
                    autoFocus
                    value={renameDraft}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    onBlur={commitRename}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename();
                      if (e.key === 'Escape') setRenamingId(null);
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-20 px-1 py-0 bg-blue-50 rounded outline-none text-xs"
                  />
                ) : (
                  <span>{page.name}</span>
                )}
                {isActive && (
                  <span className="flex items-center gap-0.5 ml-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicatePage(page.id);
                      }}
                      className="p-0.5 rounded hover:bg-slate-100 text-slate-500"
                      title="Duplicate Page"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    {project.pages.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deletePage(page.id);
                        }}
                        className="p-0.5 rounded hover:bg-red-50 text-red-500"
                        title="Delete Page"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Quiet unboxed metadata */}
      <div className="hidden sm:flex items-center gap-2 text-[11px] text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
        <span>A4 Landscape</span>
        <span aria-hidden="true">·</span>
        <span>Houses: {activeHouseCount}</span>
        <span aria-hidden="true">·</span>
        <span>
          {saving
            ? 'Saving…'
            : lastSavedAt
              ? 'Saved'
              : 'Ready'}
        </span>
      </div>
    </footer>
  );
};

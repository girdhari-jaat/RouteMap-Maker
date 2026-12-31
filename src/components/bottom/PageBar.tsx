import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  MoreHorizontal,
  Pencil,
  Plus,
  RectangleHorizontal,
  RectangleVertical,
  Trash2,
} from 'lucide-react';
import { getPageLayout, getPageOrientation } from '../../constants/template';
import { countHouses, useEditorStore } from '../../store/useEditorStore';
import { PageOrientation } from '../../types/map';

interface PageMenuState {
  pageId: string;
  left: number;
  bottom: number;
}

interface NewPageMenuState {
  left: number;
  bottom: number;
}

const MENU_WIDTH = 176;
const NEW_MENU_WIDTH = 188;
const LONG_PRESS_MS = 480;
const MOVE_CANCEL_PX = 8;

export const PageBar: React.FC = () => {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [menuState, setMenuState] = useState<PageMenuState | null>(null);
  const [newPageMenu, setNewPageMenu] = useState<NewPageMenuState | null>(null);

  const longPressTimerRef = useRef<number | null>(null);
  const startPointRef = useRef<{ x: number; y: number } | null>(null);
  const longPressFiredRef = useRef(false);

  const project = useEditorStore((s) => s.project);
  const lastSavedAt = useEditorStore((s) => s.lastSavedAt);
  const saving = useEditorStore((s) => s.saving);
  const setActivePage = useEditorStore((s) => s.setActivePage);
  const addPage = useEditorStore((s) => s.addPage);
  const setPageOrientation = useEditorStore((s) => s.setPageOrientation);
  const renamePage = useEditorStore((s) => s.renamePage);
  const duplicatePage = useEditorStore((s) => s.duplicatePage);
  const deletePage = useEditorStore((s) => s.deletePage);
  const editingTextId = useEditorStore((s) => s.editingTextId);
  const editingTemplateField = useEditorStore((s) => s.editingTemplateField);
  const isTyping = editingTextId !== null || editingTemplateField !== null;

  const activeIdx = project.pages.findIndex((p) => p.id === project.activePageId);
  const activePage = project.pages[activeIdx] || project.pages[0];
  const activeLayout = getPageLayout(activePage.orientation);
  const activeHouseCount = countHouses(activePage);
  const menuPage = menuState
    ? project.pages.find((p) => p.id === menuState.pageId) || null
    : null;
  const menuPageOrientation: PageOrientation = menuPage
    ? getPageOrientation(menuPage)
    : 'landscape';

  const cancelLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    startPointRef.current = null;
  };

  useEffect(() => {
    return () => cancelLongPress();
  }, []);

  useEffect(() => {
    if (!menuState && !newPageMenu) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuState(null);
        setNewPageMenu(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuState, newPageMenu]);

  const openMenuForPage = (pageId: string, el: HTMLElement) => {
    setNewPageMenu(null);
    const rect = el.getBoundingClientRect();
    const maxLeft = Math.max(8, window.innerWidth - MENU_WIDTH - 8);
    const left = Math.min(Math.max(8, rect.left), maxLeft);
    const bottom = Math.max(8, window.innerHeight - rect.top + 8);
    setMenuState({ pageId, left, bottom });
  };

  const openNewPageChooser = (el: HTMLElement) => {
    setMenuState(null);
    if (newPageMenu) {
      setNewPageMenu(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    const maxLeft = Math.max(8, window.innerWidth - NEW_MENU_WIDTH - 8);
    const left = Math.min(Math.max(8, rect.left), maxLeft);
    const bottom = Math.max(8, window.innerHeight - rect.top + 8);
    setNewPageMenu({ left, bottom });
  };

  const startLongPress = (
    pageId: string,
    el: HTMLElement,
    clientX: number,
    clientY: number
  ) => {
    if (renamingId === pageId) return;
    cancelLongPress();
    longPressFiredRef.current = false;
    startPointRef.current = { x: clientX, y: clientY };
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      startPointRef.current = null;
      longPressFiredRef.current = true;
      openMenuForPage(pageId, el);
    }, LONG_PRESS_MS);
  };

  const handlePointerMove = (clientX: number, clientY: number) => {
    if (!startPointRef.current) return;
    const dx = Math.abs(clientX - startPointRef.current.x);
    const dy = Math.abs(clientY - startPointRef.current.y);
    if (dx > MOVE_CANCEL_PX || dy > MOVE_CANCEL_PX) {
      cancelLongPress();
    }
  };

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
    <footer
      className={`${
        isTyping ? 'compact-tools:hidden ' : ''
      }min-h-[46px] phone-landscape:hidden bg-slate-50/95 backdrop-blur-md border-t border-slate-200/80 pl-[max(0.5rem,var(--safe-left))] pr-[max(0.5rem,var(--safe-right))] pt-1.5 pb-[max(0.45rem,var(--safe-bottom))] flex items-center justify-between gap-2 shrink-0 z-20 relative no-print`}
    >
      <div className="flex items-center gap-1 min-w-0 overflow-x-auto editor-scroll">
        <button
          onClick={goPrev}
          disabled={activeIdx <= 0}
          className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-slate-200/80 active:scale-95 text-slate-600 disabled:opacity-35 cursor-pointer shrink-0 transition-all"
          title="Previous Page"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          onClick={goNext}
          disabled={activeIdx >= project.pages.length - 1}
          className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-slate-200/80 active:scale-95 text-slate-600 disabled:opacity-35 cursor-pointer shrink-0 transition-all"
          title="Next Page"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={(e) => openNewPageChooser(e.currentTarget)}
          className={`flex items-center justify-center w-8 h-8 rounded-lg border active:scale-95 cursor-pointer shrink-0 transition-all ${
            newPageMenu
              ? 'bg-blue-50 border-blue-500 text-blue-700'
              : 'bg-white border-slate-300/90 hover:bg-blue-50 hover:border-blue-400 text-slate-700 shadow-2xs'
          }`}
          title="Add New Day Page (Choose Landscape or Portrait)"
        >
          <Plus className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1 ml-1">
          {project.pages.map((page) => {
            const isActive = page.id === project.activePageId;
            return (
              <div
                key={page.id}
                onClick={() => {
                  if (longPressFiredRef.current) {
                    longPressFiredRef.current = false;
                    return;
                  }
                  setActivePage(page.id);
                }}
                onDoubleClick={() => {
                  cancelLongPress();
                  setMenuState(null);
                  setNewPageMenu(null);
                  setRenamingId(page.id);
                  setRenameDraft(page.name);
                }}
                onTouchStart={(e) => {
                  const t = e.touches[0];
                  if (t) {
                    startLongPress(page.id, e.currentTarget, t.clientX, t.clientY);
                  }
                }}
                onTouchMove={(e) => {
                  const t = e.touches[0];
                  if (t) handlePointerMove(t.clientX, t.clientY);
                }}
                onTouchEnd={cancelLongPress}
                onTouchCancel={cancelLongPress}
                onMouseDown={(e) => {
                  if (e.button !== 0) return;
                  startLongPress(page.id, e.currentTarget, e.clientX, e.clientY);
                }}
                onMouseMove={(e) => handlePointerMove(e.clientX, e.clientY)}
                onMouseUp={cancelLongPress}
                onMouseLeave={cancelLongPress}
                onContextMenu={(e) => {
                  e.preventDefault();
                  cancelLongPress();
                  if (renamingId !== page.id) {
                    openMenuForPage(page.id, e.currentTarget);
                  }
                }}
                style={{ WebkitTouchCallout: 'none' }}
                title="Click to switch · Right-click or menu for Rename, Orientation, Copy, Delete"
                className={`group flex items-center gap-1 px-3 h-8 rounded-lg text-xs font-semibold cursor-pointer transition-all whitespace-nowrap shrink-0 border select-none ${
                  isActive
                    ? 'bg-white border-blue-600/90 text-blue-800 shadow-xs'
                    : 'bg-transparent border-transparent text-slate-600 hover:bg-slate-200/60'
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
                    className="w-20 px-1 py-0 bg-blue-50 rounded outline-none text-xs select-text"
                  />
                ) : (
                  <>
                    <span>{page.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        cancelLongPress();
                        const tabEl = e.currentTarget.parentElement || e.currentTarget;
                        openMenuForPage(page.id, tabEl);
                      }}
                      onMouseDown={(e) => e.stopPropagation()}
                      onTouchStart={(e) => e.stopPropagation()}
                      className={`hidden md:inline-flex items-center justify-center w-4 h-4 -mr-1 rounded hover:bg-slate-200/80 text-slate-400 hover:text-slate-700 cursor-pointer transition-opacity ${
                        isActive ? 'opacity-80 hover:opacity-100' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
                      }`}
                      title="Page options"
                      aria-label={`Options for ${page.name}`}
                    >
                      <MoreHorizontal className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Quiet unboxed metadata */}
      <div className="hidden sm:flex items-center gap-2 text-[11px] text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
        <span>{activeLayout.label}</span>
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

      {/* New page orientation chooser popup */}
      {newPageMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setNewPageMenu(null)}
            onContextMenu={(e) => {
              e.preventDefault();
              setNewPageMenu(null);
            }}
          />
          <div
            style={{ left: newPageMenu.left, bottom: newPageMenu.bottom, width: NEW_MENU_WIDTH }}
            className="animate-sheet-up fixed z-50 bg-white/98 backdrop-blur-md border border-slate-200/90 rounded-2xl shadow-2xl p-1.5 text-xs"
          >
            <div className="px-2 py-1 text-[11px] font-semibold text-slate-500 border-b border-slate-100 mb-1">
              New Page Orientation
            </div>
            <button
              type="button"
              onClick={() => {
                setNewPageMenu(null);
                addPage('landscape');
              }}
              className="w-full px-2.5 py-2 flex items-center gap-2.5 rounded-lg hover:bg-blue-50 text-slate-800 cursor-pointer"
            >
              <RectangleHorizontal className="w-4 h-4 text-blue-700 shrink-0" />
              <div className="flex flex-col items-start leading-tight">
                <span className="font-semibold">Landscape</span>
                <span className="text-[10px] text-slate-500 tabular-nums">A4 · 297 × 210 mm</span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setNewPageMenu(null);
                addPage('portrait');
              }}
              className="w-full px-2.5 py-2 flex items-center gap-2.5 rounded-lg hover:bg-blue-50 text-slate-800 cursor-pointer mt-0.5"
            >
              <RectangleVertical className="w-4 h-4 text-blue-700 shrink-0" />
              <div className="flex flex-col items-start leading-tight">
                <span className="font-semibold">Portrait</span>
                <span className="text-[10px] text-slate-500 tabular-nums">A4 · 210 × 297 mm</span>
              </div>
            </button>
          </div>
        </>
      )}

      {/* Long-press / Right-click floating page menu (fixed to avoid footer clipping) */}
      {menuState && menuPage && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setMenuState(null)}
            onContextMenu={(e) => {
              e.preventDefault();
              setMenuState(null);
            }}
          />
          <div
            style={{ left: menuState.left, bottom: menuState.bottom, width: MENU_WIDTH }}
            className="animate-sheet-up fixed z-50 bg-white/98 backdrop-blur-md border border-slate-200/90 rounded-2xl shadow-2xl py-1 text-xs"
          >
            <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-500 border-b border-slate-100 flex items-center justify-between gap-2">
              <span className="truncate">{menuPage.name}</span>
              <span className="text-[10px] font-normal text-slate-400 shrink-0">
                {menuPageOrientation === 'portrait' ? 'Portrait' : 'Landscape'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                const target = menuPage;
                const nextOrient: PageOrientation =
                  menuPageOrientation === 'portrait' ? 'landscape' : 'portrait';
                setMenuState(null);
                setPageOrientation(target.id, nextOrient);
              }}
              className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-blue-50 text-blue-800 font-medium cursor-pointer"
            >
              {menuPageOrientation === 'portrait' ? (
                <>
                  <RectangleHorizontal className="w-3.5 h-3.5 text-blue-700" />
                  <span>Landscape Page</span>
                </>
              ) : (
                <>
                  <RectangleVertical className="w-3.5 h-3.5 text-blue-700" />
                  <span>Portrait Page</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                const target = menuPage;
                setMenuState(null);
                setRenamingId(target.id);
                setRenameDraft(target.name);
              }}
              className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 cursor-pointer border-t border-slate-100 mt-0.5 pt-2"
            >
              <Pencil className="w-3.5 h-3.5 text-slate-500" />
              <span>Rename</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const id = menuPage.id;
                setMenuState(null);
                duplicatePage(id);
              }}
              className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-slate-500" />
              <span>Copy</span>
            </button>
            {project.pages.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const id = menuPage.id;
                  setMenuState(null);
                  deletePage(id);
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-red-50 text-red-600 cursor-pointer border-t border-slate-100 mt-0.5 pt-2"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            )}
          </div>
        </>
      )}
    </footer>
  );
};

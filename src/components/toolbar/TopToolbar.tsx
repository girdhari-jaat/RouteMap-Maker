import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BoxSelect,
  Download,
  FileDown,
  FileJson,
  FilePlus,
  FileText,
  Grid3X3,
  Image as ImageIcon,
  ImagePlus,
  Lock,
  Magnet,
  MapPin,
  Menu,
  MoreHorizontal,
  Pencil,
  Printer,
  Redo2,
  RotateCcw,
  Route,
  Save,
  Scaling,
  Undo2,
  Unlock,
  Upload,
} from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';
import { downloadProjectJson, validateProject } from '../../utils/storage';
import { importSvgToPage } from '../../utils/svg';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { TraceImagePanel } from '../common/TraceImagePanel';

interface TopToolbarProps {
  onExportPng: () => void;
  onExportPdf: () => void;
  onExportSvg: () => void;
  onPrint: () => void;
  onOpenTemplateForm: () => void;
  onOpenSettlementCounts: () => void;
  onToggleMobileSidebar: () => void;
  mobileSidebarOpen?: boolean;
  isExporting: boolean;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  onExportPng,
  onExportPdf,
  onExportSvg,
  onPrint,
  onOpenTemplateForm,
  onOpenSettlementCounts,
  onToggleMobileSidebar,
  mobileSidebarOpen = false,
  isExporting,
}) => {
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [traceMenuOpen, setTraceMenuOpen] = useState(false);
  const fileMenuRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const traceMenuRef = useRef<HTMLDivElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const svgImportInputRef = useRef<HTMLInputElement>(null);

  const project = useEditorStore((s) => s.project);
  const showGrid = useEditorStore((s) => s.showGrid);
  const snapToGrid = useEditorStore((s) => s.snapToGrid);
  const snapToStreet = useEditorStore((s) => s.snapToStreet);
  const groupSelectMode = useEditorStore((s) => s.groupSelectMode);
  const resizeHandlesEnabled = useEditorStore((s) => s.resizeHandlesEnabled);
  const templateUnlocked = useEditorStore((s) => s.templateUnlocked);
  const history = useEditorStore((s) => s.history);

  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const reverseRoute = useEditorStore((s) => s.reverseRoute);
  const toggleGrid = useEditorStore((s) => s.toggleGrid);
  const toggleSnapToGrid = useEditorStore((s) => s.toggleSnapToGrid);
  const toggleSnapToStreet = useEditorStore((s) => s.toggleSnapToStreet);
  const toggleGroupSelectMode = useEditorStore((s) => s.toggleGroupSelectMode);
  const toggleResizeHandles = useEditorStore((s) => s.toggleResizeHandles);
  const toggleTemplateUnlocked = useEditorStore((s) => s.toggleTemplateUnlocked);
  const resetTemplateOffsets = useEditorStore((s) => s.resetTemplateOffsets);
  const saveNow = useEditorStore((s) => s.saveNow);
  const createNewProject = useEditorStore((s) => s.createNewProject);
  const importProject = useEditorStore((s) => s.importProject);
  const importSvgPage = useEditorStore((s) => s.importSvgPage);
  const showToast = useEditorStore((s) => s.showToast);

  const pageHistory = history[project.activePageId] || { past: [], future: [] };
  const canUndo = pageHistory.past.length > 0;
  const canRedo = pageHistory.future.length > 0;

  useEffect(() => {
    const close = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (fileMenuRef.current && !fileMenuRef.current.contains(target)) {
        setFileMenuOpen(false);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(target)) {
        setMoreMenuOpen(false);
      }
      if (traceMenuRef.current && !traceMenuRef.current.contains(target)) {
        setTraceMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFileMenuOpen(false);
        setMoreMenuOpen(false);
        setTraceMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', close);
    window.addEventListener('touchstart', close, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', close);
      window.removeEventListener('touchstart', close);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!validateProject(parsed)) {
          showToast('Invalid project JSON file');
          return;
        }
        importProject(parsed);
      } catch {
        showToast('Could not read JSON file');
      }
    };
    reader.readAsText(file);
  };

  const handleImportSvgFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const baseName = file.name.replace(/\.svg$/i, '') || 'Imported SVG';
        const { page, exact } = importSvgToPage(String(reader.result), baseName);
        importSvgPage(page, true);
        showToast(
          exact
            ? `Imported "${page.name}" (100% lossless SVG)`
            : `Imported "${page.name}" (${page.objects.length} vector items)`
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not import SVG');
      }
    };
    reader.readAsText(file);
  };

  const handleExportSvg = () => {
    onExportSvg();
  };

  const iconBtn =
    'flex items-center justify-center min-w-[34px] h-[34px] mobile-portrait:min-w-[32px] mobile-portrait:h-[32px] phone-landscape:min-w-[32px] phone-landscape:h-[32px] rounded-lg text-slate-700 hover:bg-slate-100 active:bg-slate-200 active:scale-[0.95] disabled:opacity-35 disabled:pointer-events-none transition-all duration-150 cursor-pointer shrink-0';

  const activeBtn =
    'flex items-center justify-center min-w-[34px] h-[34px] mobile-portrait:min-w-[32px] mobile-portrait:h-[32px] phone-landscape:min-w-[32px] phone-landscape:h-[32px] rounded-lg bg-blue-50 text-blue-700 ring-1 ring-blue-200/90 active:scale-[0.95] transition-all duration-150 cursor-pointer shrink-0';

  return (
    <header className="min-h-12 phone-landscape:min-h-10 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] pl-[max(0.5rem,var(--safe-left))] pr-[max(0.5rem,var(--safe-right))] pt-[max(0.3rem,var(--safe-top))] pb-1.5 flex items-center justify-between gap-1.5 mobile-portrait:flex-wrap mobile-portrait:gap-x-1 mobile-portrait:gap-y-1 z-40 shrink-0 no-print">
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={handleImportFile}
      />
      <input
        ref={svgImportInputRef}
        type="file"
        accept=".svg,image/svg+xml"
        className="hidden"
        onChange={handleImportSvgFile}
      />

      {/* Row 1 Left (Order 1): Mobile Sidebar Toggle + Brand + File Menu */}
      <div className="order-1 flex items-center gap-1 min-w-0 shrink-0">
        <button
          onClick={onToggleMobileSidebar}
          className={`${mobileSidebarOpen ? activeBtn : iconBtn} lg:hidden`}
          title={mobileSidebarOpen ? 'Hide Tools Panel' : 'Show Tools Panel'}
          aria-label="Toggle tools panel"
          aria-pressed={mobileSidebarOpen}
        >
          <Menu className="w-4 h-4" />
        </button>

        {/* File Dropdown */}
        <div className="relative" ref={fileMenuRef}>
          <button
            onClick={() => setFileMenuOpen((o) => !o)}
            className="h-[34px] mobile-portrait:h-[30px] phone-landscape:h-[30px] px-2.5 mobile-portrait:px-1.5 rounded-lg text-xs mobile-portrait:text-[11px] font-semibold text-slate-700 hover:bg-slate-100 active:bg-slate-200 whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 transition-colors"
            title="File menu"
          >
            <FileText className="w-3.5 h-3.5 text-slate-500" />
            <span className="mobile-portrait:hidden">File</span>
          </button>

          {fileMenuOpen && (
            <div className="absolute left-0 top-10 w-56 bg-white/98 backdrop-blur-md border border-slate-200/90 rounded-xl shadow-2xl py-1.5 z-50 text-xs animate-sheet-up">
              <button
                onClick={() => {
                  setFileMenuOpen(false);
                  createNewProject();
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <FilePlus className="w-3.5 h-3.5 text-slate-500" />
                New Blank Project
              </button>
              <div className="my-1 border-t border-slate-100" />
              <button
                onClick={() => {
                  setFileMenuOpen(false);
                  void saveNow();
                  showToast('Saved locally');
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 text-slate-500" />
                Save Project
              </button>
              <button
                onClick={() => {
                  setFileMenuOpen(false);
                  importInputRef.current?.click();
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                Import Project (JSON)
              </button>
              <button
                onClick={async () => {
                  setFileMenuOpen(false);
                  const res = await downloadProjectJson(project);
                  showToast(res.message);
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <FileJson className="w-3.5 h-3.5 text-slate-500" />
                Export Project (JSON)
              </button>
              <div className="my-1 border-t border-slate-100" />
              <button
                onClick={() => {
                  setFileMenuOpen(false);
                  svgImportInputRef.current?.click();
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                Import SVG (Vector)
              </button>
              <button
                onClick={() => {
                  setFileMenuOpen(false);
                  handleExportSvg();
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 text-slate-500" />
                Export SVG (Current Page)
              </button>
              <button
                onClick={() => {
                  setFileMenuOpen(false);
                  onExportPng();
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5 text-slate-500" />
                Export PNG (Current Page)
              </button>
              <button
                onClick={() => {
                  setFileMenuOpen(false);
                  onExportPdf();
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 text-slate-500" />
                Export PDF (All Pages A4)
              </button>
              <button
                onClick={() => {
                  setFileMenuOpen(false);
                  onPrint();
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-slate-500" />
                Print A4 Page
              </button>
            </div>
          )}
        </div>

        {/* Trace Image & Page Info Fill shifted to the topmost row */}
        <div className="relative" ref={traceMenuRef}>
          {(() => {
            const activePage =
              project.pages.find((p) => p.id === project.activePageId) || project.pages[0];
            const hasTrace = Boolean(activePage.traceImage);
            return (
              <button
                onClick={() => setTraceMenuOpen((v) => !v)}
                className={`relative ${traceMenuOpen || hasTrace ? activeBtn : iconBtn}`}
                title="Background Trace Image"
                aria-label="Background trace image"
              >
                <ImagePlus className="w-4 h-4" />
                {hasTrace && activePage.traceImage?.visible && (
                  <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-blue-600" />
                )}
              </button>
            );
          })()}

          {traceMenuOpen && (
            <div className="fixed sm:absolute left-3 right-3 sm:left-0 sm:right-auto top-14 mobile-portrait:top-[52px] sm:top-10 sm:w-64 bg-white border border-slate-200 rounded-xl shadow-2xl p-3 z-50">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-900">
                  Background Trace
                </span>
                <button
                  type="button"
                  onClick={() => setTraceMenuOpen(false)}
                  className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  Done
                </button>
              </div>
              <TraceImagePanel compact />
            </div>
          )}
        </div>

        <button
          onClick={onOpenTemplateForm}
          className={iconBtn}
          title="Edit Page Info"
          aria-label="Edit Page Info"
        >
          <Pencil className="w-4 h-4" />
        </button>
      </div>

      {/* Row 2 on Mobile Portrait / Centered on Desktop (Order 2, Portrait Order 3) */}
      <div className="order-2 mobile-portrait:order-3 mobile-portrait:basis-full mobile-portrait:border-t mobile-portrait:border-slate-100 mobile-portrait:pt-1 mobile-portrait:justify-between lg:mx-auto flex items-center gap-1 min-w-0">
        <div className="w-px h-5 bg-slate-200 mx-0.5 hidden sm:block lg:hidden" />

        {/* Undo / Redo */}
        <button onClick={undo} disabled={!canUndo} className={iconBtn} title="Undo (Ctrl+Z)">
          <Undo2 className="w-4 h-4" />
        </button>
        <button onClick={redo} disabled={!canRedo} className={iconBtn} title="Redo (Ctrl+Y)">
          <Redo2 className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-slate-200 mx-0.5 hidden sm:block" />

        {/* Group Select & Resize Handles icons */}
        <button
          onClick={toggleGroupSelectMode}
          className={groupSelectMode ? activeBtn : iconBtn}
          title={`Group Select: ${groupSelectMode ? 'ON' : 'OFF'}`}
          aria-label="Toggle Group Select"
          aria-pressed={groupSelectMode}
        >
          <BoxSelect className="w-4 h-4" />
        </button>
        <button
          onClick={toggleResizeHandles}
          className={resizeHandlesEnabled ? activeBtn : iconBtn}
          title={`Resize Handles: ${resizeHandlesEnabled ? 'ON' : 'OFF'}`}
          aria-label="Toggle Resize Handles"
          aria-pressed={resizeHandlesEnabled}
        >
          <Scaling className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-slate-200 mx-0.5 hidden lg:block" />

        {/* Grid & Snap */}
        <button
          onClick={toggleGrid}
          className={`${showGrid ? activeBtn : iconBtn} hidden lg:flex mobile-portrait:flex`}
          title="Grid ON/OFF"
        >
          <Grid3X3 className="w-4 h-4" />
        </button>
        <button
          onClick={toggleSnapToGrid}
          className={`${snapToGrid ? activeBtn : iconBtn} hidden lg:flex mobile-portrait:flex`}
          title="Snap to Grid"
        >
          <Magnet className="w-4 h-4" />
        </button>
      </div>

      {/* Row 1 Right (Order 3, Portrait Order 2): Save, Export PNG, Export PDF, Print + Mobile Overflow */}
      <div className="order-3 mobile-portrait:order-2 ml-auto lg:ml-0 flex items-center gap-1 shrink-0">
        <PWAInstallButton variant="toolbar" />

        <button
          onClick={() => {
            void saveNow();
            showToast('Saved locally');
          }}
          className={`${iconBtn} hidden xl:flex`}
          title="Save Project"
        >
          <Save className="w-4 h-4" />
        </button>

        <button
          onClick={handleExportSvg}
          className="hidden lg:flex items-center gap-1 h-[32px] px-2.5 rounded-md text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
          title="Export SVG (100% Vector)"
        >
          <FileDown className="w-3.5 h-3.5" />
          SVG
        </button>

        <button
          onClick={onExportPng}
          disabled={isExporting}
          className="hidden md:flex mobile-portrait:flex items-center gap-1 h-[32px] mobile-portrait:h-[30px] px-2.5 mobile-portrait:px-2 rounded-lg text-xs mobile-portrait:text-[11px] font-semibold text-slate-700 bg-slate-100/90 hover:bg-slate-200 active:scale-[0.96] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 transition-all duration-150"
          title="Export PNG"
        >
          <ImageIcon className="w-3.5 h-3.5" />
          PNG
        </button>

        <button
          onClick={onExportPdf}
          disabled={isExporting}
          className="flex items-center gap-1 h-[32px] mobile-portrait:h-[30px] px-3 mobile-portrait:px-2.5 rounded-lg text-xs mobile-portrait:text-[11px] font-semibold text-white bg-blue-700 hover:bg-blue-800 active:scale-[0.96] shadow-xs shadow-blue-900/20 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 transition-all duration-150"
          title="Export A4 PDF"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="mobile-portrait:hidden">{isExporting ? 'Exporting…' : 'PDF'}</span>
          <span className="hidden mobile-portrait:inline">{isExporting ? 'Wait…' : 'PDF'}</span>
        </button>

        <button
          onClick={onPrint}
          className={`${iconBtn} hidden md:flex`}
          title="Print"
        >
          <Printer className="w-4 h-4" />
        </button>

        {/* More (3-dot) Menu */}
        <div className="relative" ref={moreMenuRef}>
          <button
            onClick={() => setMoreMenuOpen((o) => !o)}
            className={iconBtn}
            title="More actions"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {moreMenuOpen && (
            <div className="absolute right-0 top-10 w-56 bg-white/98 backdrop-blur-md border border-slate-200/90 rounded-xl shadow-2xl py-1.5 z-50 text-xs animate-sheet-up">
              <button
                onClick={() => {
                  setMoreMenuOpen(false);
                  reverseRoute();
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-slate-500" />
                Reverse Route
              </button>
              <button
                onClick={() => {
                  setMoreMenuOpen(false);
                  toggleSnapToStreet();
                }}
                className={`w-full px-3 py-2 flex items-center justify-between gap-2 hover:bg-slate-50 cursor-pointer ${
                  snapToStreet ? 'text-blue-700 font-semibold' : 'text-slate-700'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Route className={`w-3.5 h-3.5 ${snapToStreet ? 'text-blue-600' : 'text-slate-500'}`} />
                  Snap to Street
                </span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    snapToStreet ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {snapToStreet ? 'ON' : 'OFF'}
                </span>
              </button>
              <button
                onClick={() => {
                  setMoreMenuOpen(false);
                  toggleGroupSelectMode();
                }}
                className={`w-full px-3 py-2 flex items-center justify-between gap-2 hover:bg-slate-50 cursor-pointer ${
                  groupSelectMode ? 'text-blue-700 font-semibold' : 'text-slate-700'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <BoxSelect className={`w-3.5 h-3.5 ${groupSelectMode ? 'text-blue-600' : 'text-slate-500'}`} />
                  Group Select
                </span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    groupSelectMode ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {groupSelectMode ? 'ON' : 'OFF'}
                </span>
              </button>
              <button
                onClick={() => {
                  setMoreMenuOpen(false);
                  toggleResizeHandles();
                }}
                className={`w-full px-3 py-2 flex items-center justify-between gap-2 hover:bg-slate-50 cursor-pointer ${
                  resizeHandlesEnabled ? 'text-blue-700 font-semibold' : 'text-slate-700'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Scaling className={`w-3.5 h-3.5 ${resizeHandlesEnabled ? 'text-blue-600' : 'text-slate-500'}`} />
                  Resize Handles
                </span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    resizeHandlesEnabled ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {resizeHandlesEnabled ? 'ON' : 'OFF'}
                </span>
              </button>
              <button
                onClick={() => {
                  setMoreMenuOpen(false);
                  onOpenSettlementCounts();
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-slate-500" />
                Settlement Counts
              </button>
              <div className="my-1 border-t border-slate-100" />
              <button
                onClick={() => {
                  setMoreMenuOpen(false);
                  onOpenTemplateForm();
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                Edit Page Info Form
              </button>
              <button
                onClick={() => {
                  setMoreMenuOpen(false);
                  toggleTemplateUnlocked();
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                {templateUnlocked ? (
                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                ) : (
                  <Unlock className="w-3.5 h-3.5 text-slate-500" />
                )}
                {templateUnlocked ? 'Lock Template' : 'Unlock Template'}
              </button>
              {templateUnlocked && (
                <button
                  onClick={() => {
                    setMoreMenuOpen(false);
                    resetTemplateOffsets();
                  }}
                  className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                  Reset Template Layout
                </button>
              )}
              <div className="my-1 border-t border-slate-100 lg:hidden mobile-portrait:hidden" />
              <button
                onClick={() => {
                  setMoreMenuOpen(false);
                  toggleGrid();
                }}
                className="w-full px-3 py-2 flex lg:hidden mobile-portrait:hidden items-center gap-2 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <Grid3X3 className="w-3.5 h-3.5" />
                Grid: {showGrid ? 'ON' : 'OFF'}
              </button>
              <button
                onClick={() => {
                  setMoreMenuOpen(false);
                  toggleSnapToGrid();
                }}
                className="w-full px-3 py-2 flex lg:hidden mobile-portrait:hidden items-center gap-2 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <Magnet className="w-3.5 h-3.5" />
                Snap: {snapToGrid ? 'ON' : 'OFF'}
              </button>
              <PWAInstallButton
                variant="menu"
                onAction={() => setMoreMenuOpen(false)}
              />
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

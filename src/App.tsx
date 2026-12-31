import React, { useEffect, useRef, useState } from 'react';
import { MapCanvas, MapCanvasHandle } from './components/canvas/MapCanvas';
import { TopToolbar } from './components/toolbar/TopToolbar';
import { LeftSidebar } from './components/sidebar/LeftSidebar';
import { ContextBar } from './components/toolbar/ContextBar';
import { ContextMenu } from './components/toolbar/ContextMenu';
import { MobileToolsBar } from './components/bottom/MobileToolsBar';
import { PageBar } from './components/bottom/PageBar';
import { TemplateEditModal } from './components/modals/TemplateEditModal';
import { LegendReplaceModal } from './components/modals/LegendReplaceModal';
import { ExportValidationModal } from './components/modals/ExportValidationModal';
import { SettlementCountsModal } from './components/modals/SettlementCountsModal';
import { OfflineIndicator } from './components/common/OfflineIndicator';
import { getPageLayout } from './constants/template';
import { useEditorStore } from './store/useEditorStore';
import { downloadPng, exportProjectToPdf, waitForFonts } from './utils/export';
import { validateProjectForExport, ValidationIssue } from './utils/mapTools';
import { downloadSvg, exportPageToSvg } from './utils/svg';

type PendingExportAction = 'png' | 'pdf' | 'print' | 'svg';

export default function App() {
  const canvasRef = useRef<MapCanvasHandle>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [templateFormOpen, setTemplateFormOpen] = useState(false);
  const [settlementCountsOpen, setSettlementCountsOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [printImageUrl, setPrintImageUrl] = useState<string | null>(null);
  const [validationState, setValidationState] = useState<{
    open: boolean;
    action: PendingExportAction | null;
    label: string;
    issues: ValidationIssue[];
  }>({ open: false, action: null, label: '', issues: [] });

  const hydrate = useEditorStore((s) => s.hydrate);
  const project = useEditorStore((s) => s.project);
  const toastMessage = useEditorStore((s) => s.toastMessage);
  const showToast = useEditorStore((s) => s.showToast);
  const showSettlementCountsOnMap = useEditorStore((s) => s.showSettlementCountsOnMap);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    const clearPrint = () => setPrintImageUrl(null);
    window.addEventListener('afterprint', clearPrint);
    return () => window.removeEventListener('afterprint', clearPrint);
  }, []);

  const activePage =
    project.pages.find((p) => p.id === project.activePageId) || project.pages[0];
  const activeLayout = getPageLayout(activePage.orientation);

  const executeExportPng = async () => {
    if (!canvasRef.current || isExporting) return;
    setIsExporting(true);
    try {
      await waitForFonts();
      const dataUrl = await canvasRef.current.exportPageDataUrl(activePage, 2.5);
      if (dataUrl) {
        const label = activePage.fields.villageName || activePage.name || 'routemap';
        const res = await downloadPng(dataUrl, label);
        showToast(res.message);
      } else {
        showToast('Could not export PNG');
      }
    } catch {
      showToast('Could not export PNG');
    } finally {
      setIsExporting(false);
    }
  };

  const executeExportPdf = async () => {
    if (!canvasRef.current || isExporting) return;
    setIsExporting(true);
    try {
      const res = await exportProjectToPdf(project, (page, ratio) =>
        canvasRef.current!.exportPageDataUrl(page, ratio)
      );
      showToast(res.message);
    } catch {
      showToast('Could not export PDF');
    } finally {
      setIsExporting(false);
    }
  };

  const executeExportSvg = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const markup = exportPageToSvg(activePage, showSettlementCountsOnMap);
      const label = activePage.fields.villageName || activePage.name || 'routemap';
      const res = await downloadSvg(markup, label);
      showToast(res.message);
    } catch {
      showToast('Could not export SVG');
    } finally {
      setIsExporting(false);
    }
  };

  const executePrint = async () => {
    if (!canvasRef.current || isExporting) return;
    setIsExporting(true);
    try {
      await waitForFonts();
      const dataUrl = await canvasRef.current.exportPageDataUrl(activePage, 2.5);
      if (!dataUrl) {
        showToast('Could not prepare print view');
        return;
      }
      setPrintImageUrl(dataUrl);
      window.setTimeout(() => {
        window.print();
      }, 150);
    } finally {
      setIsExporting(false);
    }
  };

  const requestExport = (action: PendingExportAction, label: string, scope: 'page' | 'project') => {
    const issues = validateProjectForExport(project, scope);
    if (issues.length > 0) {
      setValidationState({ open: true, action, label, issues });
      return;
    }
    if (action === 'png') void executeExportPng();
    else if (action === 'pdf') void executeExportPdf();
    else if (action === 'svg') void executeExportSvg();
    else if (action === 'print') void executePrint();
  };

  const handleConfirmExportAnyway = () => {
    const action = validationState.action;
    setValidationState({ open: false, action: null, label: '', issues: [] });
    if (action === 'png') void executeExportPng();
    else if (action === 'pdf') void executeExportPdf();
    else if (action === 'svg') void executeExportSvg();
    else if (action === 'print') void executePrint();
  };

  const handleExportPng = () => requestExport('png', 'PNG', 'page');
  const handleExportPdf = () => requestExport('pdf', 'PDF', 'project');
  const handleExportSvg = () => requestExport('svg', 'SVG', 'page');
  const handlePrint = () => requestExport('print', 'Print', 'page');

  return (
    <div className="fixed inset-0 h-dvh w-full flex flex-col bg-slate-100 overflow-hidden">
      {/* Top diagrams.net-style Toolbar */}
      <TopToolbar
        onExportPng={handleExportPng}
        onExportPdf={handleExportPdf}
        onExportSvg={handleExportSvg}
        onPrint={handlePrint}
        onOpenTemplateForm={() => setTemplateFormOpen(true)}
        onOpenSettlementCounts={() => setSettlementCountsOpen(true)}
        onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)}
        mobileSidebarOpen={mobileSidebarOpen}
        isExporting={isExporting}
      />

      {/* Main Editor Body */}
      <div className="flex-1 flex flex-col lg:flex-row phone-landscape:flex-row min-h-0 overflow-hidden relative no-print">
        <LeftSidebar
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <MobileToolsBar />

        <main className="relative order-1 lg:order-none phone-landscape:order-2 flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden phone-landscape:pr-[var(--safe-right)] phone-landscape:pb-[var(--safe-bottom)]">
          <ContextBar />
          <MapCanvas ref={canvasRef} />
        </main>
      </div>

      {/* Bottom Page Navigation Bar (auto-hides in phone landscape) */}
      <PageBar />

      {/* Overlays */}
      <ContextMenu />
      <TemplateEditModal
        open={templateFormOpen}
        onClose={() => setTemplateFormOpen(false)}
      />
      <SettlementCountsModal
        open={settlementCountsOpen}
        onClose={() => setSettlementCountsOpen(false)}
      />
      <ExportValidationModal
        open={validationState.open}
        exportLabel={validationState.label}
        issues={validationState.issues}
        onCancel={() =>
          setValidationState({ open: false, action: null, label: '', issues: [] })
        }
        onExportAnyway={handleConfirmExportAnyway}
      />
      <LegendReplaceModal />

      {/* Subtle Offline Indicator */}
      <OfflineIndicator />

      {/* Subtle Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-[calc(7rem+var(--safe-bottom))] lg:bottom-12 phone-landscape:bottom-[calc(1rem+var(--safe-bottom))] left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-medium px-3.5 py-2 rounded-lg shadow-lg pointer-events-none no-print">
          {toastMessage}
        </div>
      )}

      {/* Print-only A4 View matching active page orientation */}
      {printImageUrl && (
        <>
          <style media="print">{`@page { size: A4 ${activeLayout.orientation}; margin: 0; } html, body, #root { width: ${activeLayout.mmWidth}mm; height: ${activeLayout.mmHeight}mm; }`}</style>
          <div
            className={`print-only ${
              activeLayout.isPortrait ? 'w-[210mm] h-[297mm]' : 'w-[297mm] h-[210mm]'
            }`}
          >
            <img
              src={printImageUrl}
              alt="Printable A4 Route Map"
              className={`${
                activeLayout.isPortrait ? 'w-[210mm] h-[297mm]' : 'w-[297mm] h-[210mm]'
              } object-contain block`}
            />
          </div>
        </>
      )}
    </div>
  );
}

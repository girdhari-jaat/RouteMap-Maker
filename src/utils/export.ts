import { jsPDF } from 'jspdf';
import { MapPage, RouteMapProject } from '../types/map';

export async function waitForFonts(): Promise<void> {
  if ('fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }
}

export async function downloadPng(
  dataUrl: string,
  filename: string
): Promise<void> {
  const safe = filename.trim().replace(/[^a-zA-Z0-9_-]+/g, '_').toLowerCase() || 'routemap';
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `${safe}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function exportProjectToPdf(
  project: RouteMapProject,
  renderPage: (page: MapPage, pixelRatio: number) => Promise<string | null>
): Promise<boolean> {
  await waitForFonts();
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  let added = 0;
  for (let i = 0; i < project.pages.length; i++) {
    const page = project.pages[i];
    const dataUrl = await renderPage(page, 2.2);
    if (!dataUrl) continue;
    if (added > 0) {
      pdf.addPage('a4', 'landscape');
    }
    pdf.addImage(dataUrl, 'PNG', 0, 0, 297, 210, undefined, 'FAST');
    added += 1;
  }

  if (added === 0) return false;

  const firstVillage = project.pages[0]?.fields.villageName || project.title || 'routemap';
  const safe = firstVillage.trim().replace(/[^a-zA-Z0-9_-]+/g, '_').toLowerCase() || 'routemap';
  pdf.save(`${safe}-a4-route-map.pdf`);
  return true;
}

import { jsPDF } from 'jspdf';
import { getPageLayout, getPageOrientation } from '../constants/template';
import { MapPage, RouteMapProject } from '../types/map';
import { saveFileUniversal, SaveFileResult, sanitizeFilename } from './nativeSave';

export async function waitForFonts(): Promise<void> {
  if ('fonts' in document) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>((resolve) => window.setTimeout(resolve, 3000)),
      ]);
    } catch {
      // ignore
    }
  }
}

export async function downloadPng(
  dataUrl: string,
  filename: string
): Promise<SaveFileResult> {
  const safe = sanitizeFilename(filename);
  return saveFileUniversal({
    filename: `${safe}.png`,
    data: dataUrl,
    mimeType: 'image/png',
    encoding: 'base64',
    title: `${safe}.png`,
  });
}

export async function exportProjectToPdf(
  project: RouteMapProject,
  renderPage: (page: MapPage, pixelRatio: number) => Promise<string | null>
): Promise<SaveFileResult> {
  await waitForFonts();
  const firstOrient = getPageOrientation(project.pages[0]);
  const pdf = new jsPDF({
    orientation: firstOrient,
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  let added = 0;
  for (let i = 0; i < project.pages.length; i++) {
    const page = project.pages[i];
    const layout = getPageLayout(getPageOrientation(page));
    const dataUrl = await renderPage(page, 2.2);
    if (!dataUrl) continue;
    if (added > 0) {
      pdf.addPage('a4', layout.orientation);
    }
    pdf.addImage(dataUrl, 'PNG', 0, 0, layout.mmWidth, layout.mmHeight, undefined, 'FAST');
    added += 1;
  }

  if (added === 0) {
    return { saved: false, message: 'Could not export PDF' };
  }

  const firstVillage = project.pages[0]?.fields.villageName || project.title || 'routemap';
  const safe = sanitizeFilename(firstVillage);
  const filename = `${safe}-a4-route-map.pdf`;
  const dataUri = pdf.output('datauristring');

  return saveFileUniversal({
    filename,
    data: dataUri,
    mimeType: 'application/pdf',
    encoding: 'base64',
    title: filename,
  });
}

import { getPageLayout } from '../constants/template';
import { PageOrientation, TraceImage } from '../types/map';

const MAX_TRACE_DIMENSION = 1600;
const TRACE_JPEG_QUALITY = 0.8;

/**
 * Loads an image file (including mobile camera photos), compresses it to stay
 * lightweight in RAM & IndexedDB (max 1600px side), and centers it inside DRAW_AREA.
 */
export async function compressTraceImage(
  file: File,
  orientation: PageOrientation = 'landscape'
): Promise<TraceImage> {
  const drawArea = getPageLayout(orientation).drawArea;
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read image'));
      el.src = objectUrl;
    });

    const natW = img.naturalWidth || img.width || 1;
    const natH = img.naturalHeight || img.height || 1;
    const longest = Math.max(natW, natH);
    const shrink = longest > MAX_TRACE_DIMENSION ? MAX_TRACE_DIMENSION / longest : 1;

    const canvasW = Math.max(1, Math.round(natW * shrink));
    const canvasH = Math.max(1, Math.round(natH * shrink));

    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');

    // Fill white background so transparent PNGs compress cleanly as JPEG
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.drawImage(img, 0, 0, canvasW, canvasH);

    const dataUrl = canvas.toDataURL('image/jpeg', TRACE_JPEG_QUALITY);

    // Release bitmap memory immediately
    canvas.width = 0;
    canvas.height = 0;

    // Fit initially inside active page draw area with slight margin
    const fitPad = 12;
    const maxFitW = drawArea.width - fitPad * 2;
    const maxFitH = drawArea.height - fitPad * 2;
    const fitRatio = Math.min(maxFitW / canvasW, maxFitH / canvasH);
    const width = Math.round(canvasW * fitRatio);
    const height = Math.round(canvasH * fitRatio);

    return {
      dataUrl,
      x: drawArea.x + drawArea.width / 2,
      y: drawArea.y + drawArea.height / 2,
      width,
      height,
      scale: 1,
      rotation: 0,
      opacity: 0.45,
      visible: true,
      locked: true,
      name: file.name || 'Trace Image',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

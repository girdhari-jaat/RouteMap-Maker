import Konva from 'konva';
import { TextObject } from '../types/map';

/**
 * Capitalizes the first Latin letter at the start of text or immediately
 * following whitespace, a comma (','), or a dot ('.'), leaving non-Latin scripts
 * (e.g., Urdu/Arabic) and remaining characters intact.
 */
export function capitalizeTextWords(value: string): string {
  return value.replace(
    /(^|[\s,.])([a-z])/g,
    (_, sep: string, ch: string) => sep + ch.toUpperCase()
  );
}

/**
 * Formats an input/textarea value via capitalizeTextWords while preserving
 * the active caret position if capitalization adjusted characters mid-string.
 */
export function applyCapitalizeWithCursor(
  el: HTMLInputElement | HTMLTextAreaElement,
  nextRaw: string,
  apply: (formatted: string) => void
): void {
  const start = el.selectionStart;
  const end = el.selectionEnd;
  const formatted = capitalizeTextWords(nextRaw);
  apply(formatted);
  if (formatted !== nextRaw && start !== null && end !== null) {
    requestAnimationFrame(() => {
      if (document.activeElement === el) {
        el.setSelectionRange(start, end);
      }
    });
  }
}

/**
 * Measures the tight auto-fit background box around the actual rendered text
 * (respecting font size, font family, bold/italic, word wrap, and alignment).
 */
export function measureTextBackgroundBox(t: TextObject): {
  x: number;
  y: number;
  width: number;
  height: number;
  textWidth: number;
  isUrdu: boolean;
  resolvedFontFamily: string;
  resolvedAlign: 'left' | 'center' | 'right';
} {
  const isUrdu =
    t.direction === 'rtl' ||
    /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(t.text);
  const resolvedFontFamily =
    isUrdu && !t.fontFamily.includes('Urdu') && !t.fontFamily.includes('Arabic')
      ? '"Noto Nastaliq Urdu", "Noto Sans Arabic", serif'
      : t.fontFamily;
  const resolvedAlign: 'left' | 'center' | 'right' =
    isUrdu && t.align === 'left' ? 'right' : t.align;
  const textBoxWidth = Math.max(40, t.width || 160);
  const lineHeight = isUrdu ? 1.65 : 1.25;
  const padding = 2;

  const probe = new Konva.Text({
    text: t.text || ' ',
    fontSize: t.fontSize,
    fontFamily: resolvedFontFamily,
    fontStyle: t.fontStyle || 'normal',
    width: textBoxWidth,
    lineHeight,
    padding,
    align: resolvedAlign,
  });

  const measuredW = Math.min(textBoxWidth - padding * 2, probe.getTextWidth());
  const measuredH = probe.height();
  probe.destroy();

  const padX = 4;
  const bgW = Math.max(8, measuredW + padX * 2);
  let bgX = padding - padX;
  if (resolvedAlign === 'right') {
    bgX = textBoxWidth - padding - measuredW - padX;
  } else if (resolvedAlign === 'center') {
    bgX = (textBoxWidth - measuredW) / 2 - padX;
  }

  return {
    x: bgX,
    y: 0,
    width: bgW,
    height: Math.max(t.fontSize + 4, measuredH),
    textWidth: textBoxWidth,
    isUrdu,
    resolvedFontFamily,
    resolvedAlign,
  };
}

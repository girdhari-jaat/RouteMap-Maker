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

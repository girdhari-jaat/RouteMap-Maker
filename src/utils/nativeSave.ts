import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const NATIVE_FOLDER = 'RouteMapMaker';

export interface SaveFileOptions {
  filename: string;
  /** Raw UTF-8 text (when encoding is 'utf8') OR dataURL / raw base64 string (when encoding is 'base64'). */
  data: string;
  mimeType: string;
  encoding: 'base64' | 'utf8';
  title?: string;
}

export interface SaveFileResult {
  saved: boolean;
  /** User-facing status message suitable for toast notification */
  message: string;
}

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function sanitizeFilename(raw: string, fallback = 'routemap'): string {
  return (
    raw
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .toLowerCase() || fallback
  );
}

function stripDataUrlPrefix(value: string): string {
  const commaIdx = value.indexOf(',');
  return commaIdx !== -1 && value.startsWith('data:') ? value.slice(commaIdx + 1) : value;
}

function withTimestampSuffix(filename: string): string {
  const dot = filename.lastIndexOf('.');
  const now = new Date();
  const stamp = [
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0'),
  ].join('');
  if (dot <= 0) return `${filename}_${stamp}`;
  return `${filename.slice(0, dot)}_${stamp}${filename.slice(dot)}`;
}

async function writeWithFallbackName(
  directory: Directory,
  folderPrefix: string,
  filename: string,
  payload: string,
  encoding: 'base64' | 'utf8'
): Promise<{ uri: string; finalName: string }> {
  const write = (name: string) =>
    Filesystem.writeFile({
      path: `${folderPrefix}${name}`,
      data: payload,
      directory,
      recursive: true,
      ...(encoding === 'utf8' ? { encoding: Encoding.UTF8 } : {}),
    });

  try {
    const res = await write(filename);
    return { uri: res.uri, finalName: filename };
  } catch {
    const altName = withTimestampSuffix(filename);
    const res = await write(altName);
    return { uri: res.uri, finalName: altName };
  }
}

function base64ToBlob(rawBase64: string, mimeType: string): Blob {
  const binary = atob(rawBase64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

function triggerWebDownload(
  filename: string,
  data: string,
  mimeType: string,
  encoding: 'base64' | 'utf8'
): void {
  const a = document.createElement('a');
  let objectUrl: string | null = null;

  if (encoding === 'base64') {
    try {
      const blob = base64ToBlob(stripDataUrlPrefix(data), mimeType);
      objectUrl = URL.createObjectURL(blob);
      a.href = objectUrl;
    } catch {
      a.href = data.startsWith('data:') ? data : `data:${mimeType};base64,${data}`;
    }
  } else {
    const blob = new Blob([data], { type: `${mimeType};charset=utf-8` });
    objectUrl = URL.createObjectURL(blob);
    a.href = objectUrl;
  }

  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  if (objectUrl) {
    // Give the browser a moment to start the download before revoking
    window.setTimeout(() => URL.revokeObjectURL(objectUrl!), 2000);
  }
}

/**
 * Saves a file on both Web/PWA (browser download) and Capacitor Android/iOS APK:
 * 1. Tries saving directly into public Documents/RouteMapMaker/<filename>.
 * 2. Also writes a shareable copy to Cache (if needed) and opens the native Share sheet
 *    so users can immediately view, print, send on WhatsApp, or Save to Gallery/Downloads.
 */
export async function saveFileUniversal(options: SaveFileOptions): Promise<SaveFileResult> {
  const { filename, data, mimeType, encoding, title } = options;

  if (!isNativeApp()) {
    triggerWebDownload(filename, data, mimeType, encoding);
    return {
      saved: true,
      message: `Exported ${filename}`,
    };
  }

  const payload = encoding === 'base64' ? stripDataUrlPrefix(data) : data;
  let savedToDocs = false;
  let savedName = filename;
  let shareUri: string | null = null;

  // Step 1: Attempt direct save into public Documents/RouteMapMaker/
  try {
    try {
      const perms = await Filesystem.checkPermissions();
      if (perms.publicStorage !== 'granted') {
        await Filesystem.requestPermissions();
      }
    } catch {
      // On Android 11+, Scoped Storage does not require runtime storage permission for own files
    }

    const docRes = await writeWithFallbackName(
      Directory.Documents,
      `${NATIVE_FOLDER}/`,
      filename,
      payload,
      encoding
    );
    savedToDocs = true;
    savedName = docRes.finalName;
    shareUri = docRes.uri;
  } catch (err) {
    console.warn('Could not save directly to Documents, falling back to Cache + Share:', err);
  }

  // Step 2: Prepare a Cache copy if Documents save failed so Share sheet always works on Android 8–15+
  if (!shareUri) {
    try {
      const cacheRes = await writeWithFallbackName(
        Directory.Cache,
        '',
        filename,
        payload,
        encoding
      );
      savedName = cacheRes.finalName;
      shareUri = cacheRes.uri;
    } catch (err) {
      console.error('Failed to write export to device cache:', err);
      return {
        saved: false,
        message: 'Could not save file on device storage',
      };
    }
  }

  // Step 3: Open native Android/iOS Share sheet so user can open, print, save to Gallery/Files, or share
  let shared = false;
  try {
    await Share.share({
      title: title || savedName,
      files: [shareUri],
      dialogTitle: savedToDocs
        ? `Saved to Documents/${NATIVE_FOLDER}/${savedName}`
        : `Save or Share ${savedName}`,
    });
    shared = true;
  } catch {
    // User may cancel the share sheet — still treat Documents save as success.
    // If Documents save failed, retry once from Cache if Documents URI wasn't accepted by FileProvider.
    if (savedToDocs) {
      // Already safely saved in Documents/RouteMapMaker/
    }
  }

  if (savedToDocs) {
    return {
      saved: true,
      message: `Saved: Documents/${NATIVE_FOLDER}/${savedName}`,
    };
  }

  if (shared) {
    return {
      saved: true,
      message: `Shared ${savedName}`,
    };
  }

  return {
    saved: true,
    message: `Ready: ${savedName}`,
  };
}

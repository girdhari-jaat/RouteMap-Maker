import { openDB, IDBPDatabase } from 'idb';
import { RouteMapProject } from '../types/map';
import { saveFileUniversal, SaveFileResult, sanitizeFilename } from './nativeSave';

const DB_NAME = 'routemap_maker_db';
const DB_VERSION = 1;
const STORE_NAME = 'projects';
const ACTIVE_KEY = 'latest_project';

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      },
    }).catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

const VALID_OBJECT_TYPES = new Set(['text', 'house', 'symbol', 'line', 'shape']);

function isValidMapObject(item: unknown): boolean {
  if (!item || typeof item !== 'object') return false;
  const o = item as Record<string, unknown>;
  if (typeof o.id !== 'string' || !o.id) return false;
  if (typeof o.type !== 'string' || !VALID_OBJECT_TYPES.has(o.type)) return false;
  if (typeof o.x !== 'number' || !Number.isFinite(o.x)) return false;
  if (typeof o.y !== 'number' || !Number.isFinite(o.y)) return false;
  if (o.type === 'line') {
    if (!Array.isArray(o.points) || o.points.length < 2) return false;
  }
  if (o.type === 'house') {
    if (typeof o.houseNumber !== 'number' || !Number.isFinite(o.houseNumber)) return false;
  }
  return true;
}

export async function saveProjectToDb(project: RouteMapProject): Promise<void> {
  try {
    const db = await getDb();
    await db.put(STORE_NAME, project, ACTIVE_KEY);
  } catch (err) {
    console.error('Failed to save project to IndexedDB:', err);
  }
}

export async function loadProjectFromDb(): Promise<RouteMapProject | null> {
  try {
    const db = await getDb();
    const data = await db.get(STORE_NAME, ACTIVE_KEY);
    if (data && validateProject(data)) {
      const sanitizedPages = data.pages.map((p) => ({
        ...p,
        objects: p.objects.filter(isValidMapObject),
      }));
      const activePageId = sanitizedPages.some((p) => p.id === data.activePageId)
        ? data.activePageId
        : sanitizedPages[0].id;
      return {
        ...data,
        pages: sanitizedPages,
        activePageId,
      };
    }
    return null;
  } catch (err) {
    console.error('Failed to load project from IndexedDB:', err);
    return null;
  }
}

export function validateProject(data: unknown): data is RouteMapProject {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Partial<RouteMapProject>;
  if (typeof candidate.id !== 'string' || typeof candidate.activePageId !== 'string') {
    return false;
  }
  if (!Array.isArray(candidate.pages) || candidate.pages.length === 0) {
    return false;
  }
  for (const page of candidate.pages) {
    if (!page || typeof page !== 'object') return false;
    if (typeof page.id !== 'string' || typeof page.name !== 'string') return false;
    if (!page.fields || typeof page.fields !== 'object') return false;
    if (!page.houseSettings || typeof page.houseSettings !== 'object') return false;
    if (!Array.isArray(page.objects)) return false;
    if (page.objects.some((o) => !isValidMapObject(o))) return false;
  }
  return true;
}

export async function downloadProjectJson(
  project: RouteMapProject
): Promise<SaveFileResult> {
  const safeName = sanitizeFilename(project.title || 'routemap-project', 'routemap-project');
  const filename = `${safeName}.routemap.json`;
  return saveFileUniversal({
    filename,
    data: JSON.stringify(project, null, 2),
    mimeType: 'application/json',
    encoding: 'utf8',
    title: filename,
  });
}

import { openDB, IDBPDatabase } from 'idb';
import { RouteMapProject } from '../types/map';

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
    });
  }
  return dbPromise;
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
      return data;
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
  }
  return true;
}

export function downloadProjectJson(project: RouteMapProject): void {
  const safeName = (project.title || 'routemap-project')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .toLowerCase();
  const blob = new Blob([JSON.stringify(project, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.routemap.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

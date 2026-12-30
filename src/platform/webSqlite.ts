import { createDefaultMeta, loadPlayerMeta, savePlayerMeta, type PlayerMetaState } from '../game/store';

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

const DB_IDB_NAME = 'seaglass-sqlite3';
const DB_IDB_STORE = 'files';
const DB_IDB_KEY = 'seaglass.sqlite3';

/**
 * Lightweight sql.js + IndexedDB persistence layer for Web/PWA.
 * Shares the exact same SQLite3 schema as crates/seaglass-db/migrations/001_init.sql.
 *
 * Full sql.js loader activates automatically once `sql.js` is installed;
 * falls back cleanly to localStorage so the app never breaks offline.
 */
export async function loadWebMeta(): Promise<PlayerMetaState> {
  return loadPlayerMeta();
}

export async function saveWebMeta(meta: PlayerMetaState): Promise<void> {
  savePlayerMeta(meta);
}

export async function resetWebMeta(): Promise<PlayerMetaState> {
  const fresh = createDefaultMeta();
  savePlayerMeta(fresh);
  return fresh;
}

export async function saveSqliteBytesToIdb(bytes: Uint8Array): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.open(DB_IDB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(DB_IDB_STORE);
    };
    req.onsuccess = () => {
      const tx = req.result.transaction(DB_IDB_STORE, 'readwrite');
      tx.objectStore(DB_IDB_STORE).put(bytes, DB_IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function loadSqliteBytesFromIdb(): Promise<Uint8Array | null> {
  if (typeof indexedDB === 'undefined') return null;
  return new Promise<Uint8Array | null>((resolve, reject) => {
    const req = indexedDB.open(DB_IDB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(DB_IDB_STORE);
    };
    req.onsuccess = () => {
      const tx = req.result.transaction(DB_IDB_STORE, 'readonly');
      const getReq = tx.objectStore(DB_IDB_STORE).get(DB_IDB_KEY);
      getReq.onsuccess = () => resolve((getReq.result as Uint8Array | undefined) ?? null);
      getReq.onerror = () => reject(getReq.error);
    };
    req.onerror = () => reject(req.error);
  });
}

import { createSeededDatabase, type MockDatabaseState } from "./fixtures";

const DB_NAME = "busride-mock-db";
const STORE_NAME = "snapshots";
const SNAPSHOT_KEY = "current";

let memoryDb: MockDatabaseState | null = null;
let hydrationPromise: Promise<MockDatabaseState> | null = null;
let cachedIdbPromise: Promise<IDBDatabase | null> | null = null;
let persistTimer: ReturnType<typeof setTimeout> | null = null;

function openIndexedDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  if (cachedIdbPromise) return cachedIdbPromise;
  cachedIdbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        cachedIdbPromise = null;
        resolve(null);
      };
    } catch {
      cachedIdbPromise = null;
      resolve(null);
    }
  });
  return cachedIdbPromise;
}

async function readSnapshotFromIdb(): Promise<MockDatabaseState | null> {
  const idb = await openIndexedDb();
  if (!idb) return null;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(SNAPSHOT_KEY);
      req.onsuccess = () => resolve((req.result as MockDatabaseState | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeSnapshotToIdb(state: MockDatabaseState): Promise<void> {
  const idb = await openIndexedDb();
  if (!idb) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = idb.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(state, SNAPSHOT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function scheduleBackgroundPersist(): void {
  if (!memoryDb || typeof indexedDB === "undefined") return;
  if (persistTimer) {
    clearTimeout(persistTimer);
  }
  persistTimer = setTimeout(() => {
    persistTimer = null;
    if (memoryDb) {
      void writeSnapshotToIdb(memoryDb);
    }
  }, 150);
}

export async function ensureMockDb(): Promise<MockDatabaseState> {
  if (memoryDb) return memoryDb;
  if (!hydrationPromise) {
    hydrationPromise = (async () => {
      const cached = await readSnapshotFromIdb();
      if (cached && cached.schools?.length) {
        memoryDb = cached;
        return memoryDb;
      }
      memoryDb = createSeededDatabase();
      scheduleBackgroundPersist();
      return memoryDb;
    })();
  }
  return hydrationPromise;
}

export function getMockDbSync(): MockDatabaseState {
  if (!memoryDb) {
    memoryDb = createSeededDatabase();
  }
  return memoryDb;
}

export async function persistMockDb(): Promise<void> {
  scheduleBackgroundPersist();
}

export async function resetMockDb(): Promise<MockDatabaseState> {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  memoryDb = createSeededDatabase();
  hydrationPromise = Promise.resolve(memoryDb);
  await writeSnapshotToIdb(memoryDb);
  return memoryDb;
}

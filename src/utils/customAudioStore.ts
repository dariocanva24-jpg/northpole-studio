export type CustomAudioSlot = 'music' | 'voice';
export type CustomVoiceMode = 'replace' | 'intro';

export interface CustomAudioMeta {
  slot: CustomAudioSlot;
  name: string;
  mimeType: string;
  size: number;
  updatedAt: number;
}

interface StoredAudioRecord extends CustomAudioMeta {
  blob: Blob;
}

const DB_NAME = 'np_oriente_audio_db';
const DB_VERSION = 1;
const STORE_NAME = 'audio_files';
const VOICE_MODE_KEY = 'np_oriente_custom_voice_mode_v1';

const memoryFallback = new Map<CustomAudioSlot, StoredAudioRecord>();
const activeUrls = new Map<CustomAudioSlot, string>();

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'slot' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function revokeSlotUrl(slot: CustomAudioSlot): void {
  const prev = activeUrls.get(slot);
  if (prev) {
    try {
      URL.revokeObjectURL(prev);
    } catch {
      // ignore
    }
    activeUrls.delete(slot);
  }
}

function notifyAudioChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('np-custom-audio-changed'));
  }
}

export async function saveCustomAudio(
  slot: CustomAudioSlot,
  file: File,
): Promise<CustomAudioMeta> {
  const record: StoredAudioRecord = {
    slot,
    name: file.name || `${slot}-audio`,
    mimeType: file.type || 'audio/mpeg',
    size: file.size,
    updatedAt: Date.now(),
    blob: file,
  };

  revokeSlotUrl(slot);
  memoryFallback.set(slot, record);

  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          resolve();
        };
      } catch {
        db.close();
        resolve();
      }
    });
  }

  notifyAudioChange();

  return {
    slot: record.slot,
    name: record.name,
    mimeType: record.mimeType,
    size: record.size,
    updatedAt: record.updatedAt,
  };
}

export async function getCustomAudioRecord(
  slot: CustomAudioSlot,
): Promise<StoredAudioRecord | null> {
  const mem = memoryFallback.get(slot);
  if (mem) return mem;

  const db = await openDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(slot);
      req.onsuccess = () => {
        const res = (req.result as StoredAudioRecord | undefined) ?? null;
        if (res) memoryFallback.set(slot, res);
        db.close();
        resolve(res);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function getCustomAudioUrl(slot: CustomAudioSlot): Promise<string | null> {
  const existing = activeUrls.get(slot);
  if (existing) return existing;

  const rec = await getCustomAudioRecord(slot);
  if (!rec || !rec.blob) return null;

  try {
    const url = URL.createObjectURL(rec.blob);
    activeUrls.set(slot, url);
    return url;
  } catch {
    return null;
  }
}

export async function getCustomAudioMeta(
  slot: CustomAudioSlot,
): Promise<CustomAudioMeta | null> {
  const rec = await getCustomAudioRecord(slot);
  if (!rec) return null;
  return {
    slot: rec.slot,
    name: rec.name,
    mimeType: rec.mimeType,
    size: rec.size,
    updatedAt: rec.updatedAt,
  };
}

export async function clearCustomAudio(slot: CustomAudioSlot): Promise<void> {
  revokeSlotUrl(slot);
  memoryFallback.delete(slot);

  const db = await openDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(slot);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
  notifyAudioChange();
}

export function loadCustomVoiceMode(): CustomVoiceMode {
  try {
    const val = window.localStorage.getItem(VOICE_MODE_KEY);
    return val === 'intro' ? 'intro' : 'replace';
  } catch {
    return 'replace';
  }
}

export function saveCustomVoiceMode(mode: CustomVoiceMode): void {
  try {
    window.localStorage.setItem(VOICE_MODE_KEY, mode);
  } catch {
    // ignore
  }
}

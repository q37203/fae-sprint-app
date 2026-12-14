import type { RecordingMeta } from '../types';

const DB_NAME = 'fae_sprint_audio_v1';
const DB_VERSION = 1;
const STORE_NAME = 'recordings';

interface StoredRecording extends RecordingMeta {
  blob: Blob;
}

let cachedDbPromise: Promise<IDBDatabase> | null = null;

function openAudioDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('当前浏览器不支持 IndexedDB，无法保存本地录音。'));
  }

  if (cachedDbPromise) {
    return cachedDbPromise;
  }

  cachedDbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        cachedDbPromise = null;
      };
      db.onclose = () => {
        cachedDbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      cachedDbPromise = null;
      reject(request.error ?? new Error('打开本地录音数据库失败。'));
    };
  });

  return cachedDbPromise;
}

/**
 * 保存一条录音及其音频 Blob 到本地 IndexedDB。
 */
export async function saveRecording(meta: RecordingMeta, blob: Blob): Promise<void> {
  const db = await openAudioDb();
  const record: StoredRecording = {
    ...meta,
    blob,
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('保存录音失败。'));
    tx.onabort = () => reject(tx.error ?? new Error('保存录音事务被中止。'));
  });
}

/**
 * 列出本地所有录音元数据（不含 Blob，按 createdAt 降序排列）。
 */
export async function listRecordings(): Promise<RecordingMeta[]> {
  const db = await openAudioDb();

  const records = await new Promise<StoredRecording[]>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).getAll();
    request.onsuccess = () => {
      resolve((request.result as StoredRecording[]) ?? []);
    };
    request.onerror = () => reject(request.error ?? new Error('读取录音列表失败。'));
  });

  return records
    .map(({ blob: _blob, ...meta }) => meta)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/**
 * 根据录音 ID 获取对应的音频 Blob；不存在时返回 null。
 */
export async function getRecordingBlob(id: string): Promise<Blob | null> {
  const db = await openAudioDb();

  const record = await new Promise<StoredRecording | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).get(id);
    request.onsuccess = () => resolve(request.result as StoredRecording | undefined);
    request.onerror = () => reject(request.error ?? new Error('读取录音音频失败。'));
  });

  return record?.blob ?? null;
}

/**
 * 删除指定 ID 的本地录音。
 */
export async function deleteRecording(id: string): Promise<void> {
  const db = await openAudioDb();

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('删除录音失败。'));
    tx.onabort = () => reject(tx.error ?? new Error('删除录音事务被中止。'));
  });
}

/**
 * 清空本地 IndexedDB 中的全部录音。
 */
export async function clearRecordings(): Promise<void> {
  const db = await openAudioDb();

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('清空录音库失败。'));
    tx.onabort = () => reject(tx.error ?? new Error('清空录音库事务被中止。'));
  });
}

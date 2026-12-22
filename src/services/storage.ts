import type { ChatSession } from '../types';
import { packHistory, unpackHistory } from './assets';

const DATABASE = 'sepidgpt';
let database: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
  if (!database) {
    let blocked = false;
    database = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DATABASE, 2);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('state')) db.createObjectStore('state');
        if (!db.objectStoreNames.contains('assets')) db.createObjectStore('assets');
      };
      request.onsuccess = () => {
        if (blocked) {
          request.result.close();
          database = undefined;
          return;
        }
        request.result.onversionchange = () => {
          request.result.close();
          database = undefined;
        };
        resolve(request.result);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => {
        blocked = true;
        reject(new Error('Close other SepidGPT tabs and try again.'));
      };
    }).catch((error) => {
      // An IDB open request cannot be cancelled. Do not queue another upgrade behind
      // the blocked request; reuse this rejection until it unblocks or the tab reloads.
      if (!blocked) database = undefined;
      throw error;
    });
  }
  return database;
}

export async function readChatDatabase(): Promise<ChatSession[] | undefined> {
  const db = await openDatabase();
  const saved = await new Promise<ChatSession[] | undefined>((resolve, reject) => {
    const request = db.transaction('state').objectStore('state').get('chats');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  if (!saved) return undefined;
  return unpackHistory(
    saved,
    (id) =>
      new Promise((resolve, reject) => {
        const request = db.transaction('assets').objectStore('assets').get(id);
        request.onsuccess = () =>
          typeof request.result === 'string'
            ? resolve(request.result)
            : reject(new Error('Attachment missing'));
        request.onerror = () => reject(request.error);
      })
  );
}

export async function writeChatDatabase(chats: ChatSession[]): Promise<void> {
  const db = await openDatabase();
  const { history, writes } = packHistory(chats);
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(['state', 'assets'], 'readwrite');
    const assets = transaction.objectStore('assets');
    for (const [id, data] of writes) {
      const existing = assets.getKey(id);
      existing.onsuccess = () => {
        if (existing.result === undefined) assets.put(data, id);
      };
    }
    const cursor = assets.openKeyCursor();
    cursor.onsuccess = () => {
      const item = cursor.result;
      if (!item) return;
      if (!writes.has(String(item.key))) assets.delete(item.key);
      item.continue();
    };
    transaction.objectStore('state').put(history, 'chats');
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () =>
      reject(transaction.error || new Error('Storage transaction aborted.'));
  });
}

// Keep writes ordered, including native writes. A failed save must not block later saves.
let saveQueue: Promise<void> = Promise.resolve();
export function queueChatSave(write: () => Promise<void>): Promise<void> {
  const pending = saveQueue.catch(() => {}).then(write);
  saveQueue = pending;
  return pending;
}

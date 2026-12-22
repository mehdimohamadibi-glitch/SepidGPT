import 'fake-indexeddb/auto';
import { expect, it } from 'vitest';
import { readChatDatabase, writeChatDatabase } from '../src/services/storage';

it('does not queue endless upgrade requests behind an old tab and recovers after it closes', async () => {
  const old = await new Promise<IDBDatabase>((resolve) => {
    const request = indexedDB.open('sepidgpt', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('state');
    request.onsuccess = () => resolve(request.result);
  });
  try {
    await expect(writeChatDatabase([])).rejects.toThrow('Close other');
    await expect(writeChatDatabase([])).rejects.toThrow('Close other');
    await expect(readChatDatabase()).rejects.toThrow('Close other');
  } finally {
    old.close();
  }
  await new Promise((resolve) => setTimeout(resolve, 20));
  await writeChatDatabase([]);
  expect(await readChatDatabase()).toEqual([]);
});

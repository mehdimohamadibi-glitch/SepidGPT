import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { packHistory, unpackHistory } from '../src/services/assets';
import { DEFAULT_APP_SETTINGS } from '../src/constants/models';
import { separateCredentials } from '../src/services/credentials';
import { createDemoChat } from '../src/constants/demo';
import { buildApiMessages } from '../src/services/conversation';
import { readChatDatabase, writeChatDatabase } from '../src/services/storage';

describe('attachment separation', () => {
  const sample = () => {
    const chat = createDemoChat('en');
    chat.messages[0].attachments = [
      {
        id: 'image',
        name: 'test.png',
        type: 'image',
        mimeType: 'image/png',
        size: 3,
        data: 'data:image/png;base64,YWJj'
      }
    ];
    return chat;
  };
  it('packs media into references, reuses unchanged assets and restores a portable history', async () => {
    const chats = [sample()];
    const first = packHistory(chats);
    const second = packHistory(chats);
    expect(JSON.stringify(first.history)).not.toContain('data:image/png');
    expect([...first.writes.keys()]).toEqual([...second.writes.keys()]);
    expect(await unpackHistory(first.history, async (id) => first.writes.get(id)!)).toEqual(chats);
    expect(chats[0].messages[0].attachments![0].data).toContain('data:image');
  });
  it('stores references in metadata while hydrating public history and removes orphan assets', async () => {
    const chats = [sample()];
    await writeChatDatabase(chats);
    const db = await new Promise<IDBDatabase>((resolve) => {
      const req = indexedDB.open('sepidgpt', 2);
      req.onsuccess = () => resolve(req.result);
    });
    const get = (store: string, key: string) =>
      new Promise<unknown>((resolve) => {
        const req = db.transaction(store).objectStore(store).get(key);
        req.onsuccess = () => resolve(req.result);
      });
    expect(JSON.stringify(await get('state', 'chats'))).toContain('sepid-asset:');
    expect(await readChatDatabase()).toEqual(chats);
    await writeChatDatabase([]);
    const count = await new Promise<number>((resolve) => {
      const req = db.transaction('assets').objectStore('assets').count();
      req.onsuccess = () => resolve(req.result);
    });
    expect(count).toBe(0);
    db.close();
  });
  it('reports missing assets rather than quietly discarding an attachment', async () => {
    const { history } = packHistory([sample()]);
    await expect(
      unpackHistory(history, async () => {
        throw new Error('missing');
      })
    ).rejects.toThrow('missing');
  });
});
describe('credential boundaries', () => {
  it('strips active and profile keys from public settings without mutating the runtime settings', () => {
    const settings = {
      ...DEFAULT_APP_SETTINGS,
      apiKey: 'active-secret',
      profiles: [
        { id: 'one', name: 'Work', key: 'profile-secret', baseUrl: 'https://example.test/v1' }
      ]
    };
    const { publicSettings, secret } = separateCredentials(settings);
    expect(JSON.stringify(publicSettings)).not.toContain('active-secret');
    expect(JSON.stringify(publicSettings)).not.toContain('profile-secret');
    expect(JSON.parse(secret)).toEqual({
      apiKey: 'active-secret',
      profiles: { one: 'profile-secret' }
    });
    expect(settings.profiles[0].key).toBe('profile-secret');
  });
});
describe('conversation payload', () => {
  it('keeps system instructions, text files and vision input separate', () => {
    const chat = createDemoChat('en');
    chat.messages[0].attachments = [
      { id: 'x', name: 'a.py', type: 'text', mimeType: 'text/plain', size: 3, data: 'x=1' }
    ];
    const payload = buildApiMessages(chat.messages, 'Be concise', 'gpt-4o');
    expect(payload[0]).toEqual({ role: 'system', content: 'Be concise' });
    expect(payload[1].content).toContain('x=1');
  });
});

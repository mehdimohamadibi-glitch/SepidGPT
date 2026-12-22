import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createBackup, mergeChats, parseBackup } from '../src/services/backup';
import { queueChatSave, readChatDatabase, writeChatDatabase } from '../src/services/storage';
import { createDemoChat } from '../src/constants/demo';

describe('portable history', () => {
  it('roundtrips Persian content without exporting connection settings', () => {
    const chat = createDemoChat('fa');
    const exported = createBackup([chat]);
    expect(parseBackup(exported)).toEqual([chat]);
    expect(exported).not.toContain('apiKey');
    expect(exported).not.toContain('profiles');
  });
  it('rejects malformed chat, attachment, media, duplicate IDs and unsupported versions', () => {
    const chat = createDemoChat('en');
    for (const change of [
      { ...chat, messages: null },
      { ...chat, updatedAt: 'yesterday' },
      {
        ...chat,
        messages: [
          {
            ...chat.messages[0],
            attachments: [
              {
                id: 'x',
                name: 'x',
                mimeType: 'image/png',
                size: 1,
                type: 'image',
                data: 'javascript:alert(1)'
              }
            ]
          }
        ]
      },
      { ...chat, messages: [{ ...chat.messages[0], generatedImages: 'bad' }] }
    ])
      expect(() => parseBackup(createBackup([change as never]))).toThrow();
    expect(() => parseBackup(createBackup([chat, chat]))).toThrow();
    expect(() => parseBackup('{"app":"SepidGPT","version":2,"chats":[]}')).toThrow();
  });
  it('restores partial responses without permanent loading spinners', () => {
    const chat = createDemoChat('fa');
    chat.messages[1].isStreaming = true;
    expect(parseBackup(createBackup([chat]))[0].messages[1].isStreaming).toBe(false);
  });
  it('merges without overwriting local conversations', () => {
    const local = createDemoChat('fa');
    const incoming = { ...local, title: 'changed' };
    const english = createDemoChat('en');
    expect(mergeChats([local], [incoming, english])).toEqual([local, english]);
  });
});
describe('durable history', () => {
  it('stores media larger than a typical localStorage quota', async () => {
    const chat = createDemoChat('fa');
    chat.messages[0].attachments = [
      {
        id: 'large',
        name: 'large.png',
        type: 'image',
        mimeType: 'image/png',
        size: 6000000,
        data: 'data:image/png;base64,' + 'A'.repeat(8 * 1024 * 1024)
      }
    ];
    await writeChatDatabase([chat]);
    expect(await readChatDatabase()).toEqual([chat]);
  });
  it('serializes concurrent saves and recovers after a failed save', async () => {
    const writes: number[] = [];
    const first = queueChatSave(async () => {
      await Promise.resolve();
      writes.push(1);
    });
    const second = queueChatSave(async () => {
      writes.push(2);
      throw new Error('full');
    });
    const third = queueChatSave(async () => {
      writes.push(3);
    });
    await first;
    await expect(second).rejects.toThrow('full');
    await third;
    expect(writes).toEqual([1, 2, 3]);
  });
});

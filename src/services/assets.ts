import type { ChatSession } from '../types';

const PREFIX = 'sepid-asset:';
const cache = new Map<string, { data: string; id: string }>();
function fields(
  chats: ChatSession[],
  visit: (object: Record<string, unknown>, key: string, slot: string) => void
) {
  for (const chat of chats)
    for (const message of chat.messages) {
      for (const [group, key] of [
        ['attachments', 'data'],
        ['generatedImages', 'url'],
        ['generatedVideos', 'url'],
        ['generatedAudios', 'url']
      ] as const) {
        const items = message[group] || [];
        items.forEach((item, index) =>
          visit(
            item as unknown as Record<string, unknown>,
            key,
            JSON.stringify([chat.id, message.id, group, index])
          )
        );
      }
    }
}
export function packHistory(chats: ChatSession[]) {
  const history = structuredClone(chats);
  const writes = new Map<string, string>();
  const referenced = new Set<string>();
  fields(history, (object, key, slot) => {
    const data = object[key];
    if (typeof data !== 'string' || (!data.startsWith('data:') && data.length < 16384)) return;
    const cached = cache.get(slot);
    const id = cached?.data === data ? cached.id : crypto.randomUUID();
    // Include all referenced assets; the backend decides which already exist.
    writes.set(id, data);
    referenced.add(id);
    cache.set(slot, { data, id });
    object[key] = PREFIX + id;
  });
  for (const [slot, value] of cache) if (!referenced.has(value.id)) cache.delete(slot);
  return { history, writes };
}
export async function unpackHistory(
  chats: ChatSession[],
  read: (id: string) => Promise<string>
): Promise<ChatSession[]> {
  const history = structuredClone(chats);
  const pending: Promise<void>[] = [];
  fields(history, (object, key) => {
    const value = object[key];
    if (typeof value === 'string' && value.startsWith(PREFIX)) {
      const id = value.slice(PREFIX.length);
      if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error('Invalid attachment reference');
      pending.push(
        read(id).then((data) => {
          object[key] = data;
        })
      );
    }
  });
  await Promise.all(pending);
  return history;
}

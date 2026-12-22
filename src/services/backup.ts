import type { ChatSession } from '../types';

export const MAX_BACKUP_BYTES = 50 * 1024 * 1024;
const record = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));
const text = (value: unknown): value is string => typeof value === 'string';
const number = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const optional = (obj: Record<string, unknown>, key: string, check: (value: unknown) => boolean) =>
  obj[key] === undefined || check(obj[key]);
const mediaUrl = (value: unknown) =>
  text(value) && /^(https?:\/\/|data:(image|audio|video)\/)/i.test(value);

export function createBackup(chats: ChatSession[]): string {
  return JSON.stringify(
    { app: 'SepidGPT', version: 1, exportedAt: new Date().toISOString(), chats },
    null,
    2
  );
}

export function parseBackup(input: string, maxBytes = MAX_BACKUP_BYTES): ChatSession[] {
  if (Number.isFinite(maxBytes) && new TextEncoder().encode(input).length > maxBytes)
    throw new Error('backup-too-large');
  const parsed: unknown = JSON.parse(input);
  if (
    !record(parsed) ||
    parsed.app !== 'SepidGPT' ||
    parsed.version !== 1 ||
    !Array.isArray(parsed.chats)
  ) {
    throw new Error('invalid-backup');
  }
  const ids = new Set<string>();
  for (const chat of parsed.chats) {
    if (
      !record(chat) ||
      !text(chat.id) ||
      !chat.id ||
      ids.has(chat.id) ||
      !text(chat.title) ||
      !text(chat.model) ||
      !number(chat.createdAt) ||
      !number(chat.updatedAt) ||
      !optional(chat, 'deletedAt', number) ||
      !optional(chat, 'pinned', (v) => typeof v === 'boolean') ||
      !optional(chat, 'systemPrompt', text) ||
      !optional(chat, 'activeSkillIds', (v) => Array.isArray(v) && v.every(text)) ||
      !Array.isArray(chat.messages)
    )
      throw new Error('invalid-chat');
    ids.add(chat.id);
    const messageIds = new Set<string>();
    for (const message of chat.messages) {
      if (
        !record(message) ||
        !text(message.id) ||
        !message.id ||
        messageIds.has(message.id) ||
        !['user', 'assistant', 'system'].includes(String(message.role)) ||
        !text(message.content) ||
        !number(message.createdAt) ||
        !optional(message, 'model', text) ||
        !optional(message, 'error', text) ||
        !optional(message, 'progressText', text) ||
        !optional(
          message,
          'usage',
          (v) =>
            record(v) &&
            ['promptTokens', 'completionTokens', 'totalTokens'].every((key) =>
              optional(v, key, number)
            )
        )
      ) {
        throw new Error('invalid-message');
      }
      messageIds.add(message.id);
      if (
        !optional(
          message,
          'attachments',
          (v) =>
            Array.isArray(v) &&
            v.every(
              (a) =>
                record(a) &&
                text(a.id) &&
                text(a.name) &&
                text(a.mimeType) &&
                number(a.size) &&
                text(a.data) &&
                ['image', 'audio', 'video', 'text'].includes(String(a.type)) &&
                (a.type === 'text' || mediaUrl(a.data))
            )
        )
      ) {
        throw new Error('invalid-attachment');
      }
      for (const key of ['generatedImages', 'generatedVideos', 'generatedAudios']) {
        if (
          !optional(
            message,
            key,
            (v) =>
              Array.isArray(v) &&
              v.every(
                (m) =>
                  record(m) &&
                  mediaUrl(m.url) &&
                  text(m.model) &&
                  (key === 'generatedAudios'
                    ? text(m.text) && text(m.voice) && text(m.format)
                    : text(m.prompt) && text(m.size))
              )
          )
        ) {
          throw new Error('invalid-media');
        }
      }
      if (
        !optional(
          message,
          'embeddingResult',
          (v) =>
            record(v) &&
            text(v.model) &&
            number(v.dimensions) &&
            Array.isArray(v.vector) &&
            v.vector.every(number)
        )
      )
        throw new Error('invalid-embedding');
      // A saved partial answer must never reopen in a perpetual loading state.
      if (message.isStreaming) message.isStreaming = false;
    }
  }
  return parsed.chats as unknown as ChatSession[];
}

export function mergeChats(existing: ChatSession[], incoming: ChatSession[]): ChatSession[] {
  const ids = new Set(existing.map((chat) => chat.id));
  return [...existing, ...incoming.filter((chat) => !ids.has(chat.id))];
}

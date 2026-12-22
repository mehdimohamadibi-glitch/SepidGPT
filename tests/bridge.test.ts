import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { desktopBridge } from '../src/services/bridge';
import type { StreamEventPayload } from '../src/types';

afterEach(() => vi.unstubAllGlobals());
const payload = {
  streamId: 'test',
  baseUrl: 'https://example.test/v1/',
  apiKey: 'test-key',
  model: 'test-model',
  messages: [{ role: 'user', content: 'سلام' }],
  temperature: 0.7,
  maxTokens: 100,
  stream: true
};
describe('provider interoperability', () => {
  it('accepts a JSON response when a compatible provider ignores streaming', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: 'سلام' } }],
            usage: { total_tokens: 4 }
          }),
          { headers: { 'Content-Type': 'application/json' } }
        )
      );
    vi.stubGlobal('fetch', fetchMock);
    const updates: StreamEventPayload[] = [];
    const off = desktopBridge.onChatStreamEvent((v) => updates.push(v));
    try {
      await desktopBridge.startChatStream(payload);
    } finally {
      off();
    }
    expect(fetchMock.mock.calls[0][0]).toBe('https://example.test/v1/chat/completions');
    expect(updates.map((v) => v.type)).toEqual(['delta', 'done']);
    expect(updates[0].content).toBe('سلام');
    expect(updates[1].usage?.totalTokens).toBe(4);
  });
  it('reports authorization failures once without a success event', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(new Response('{"error":{"message":"Invalid key"}}', { status: 401 }))
    );
    const updates: StreamEventPayload[] = [];
    const off = desktopBridge.onChatStreamEvent((v) => updates.push(v));
    try {
      await desktopBridge.startChatStream(payload);
    } finally {
      off();
    }
    expect(updates).toHaveLength(1);
    expect(updates[0].type).toBe('error');
    expect(updates[0].error).toContain('401');
  });
  it('cancels pending chat requests without leaving the stream active', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url, options: RequestInit) =>
          new Promise((_resolve, reject) => {
            options.signal?.addEventListener('abort', () =>
              reject(new DOMException('Aborted', 'AbortError'))
            );
          })
      )
    );
    const updates: StreamEventPayload[] = [];
    const off = desktopBridge.onChatStreamEvent((v) => updates.push(v));
    try {
      const request = desktopBridge.startChatStream(payload);
      await desktopBridge.abortChatStream(payload.streamId);
      expect(await request).toMatchObject({ aborted: true });
    } finally {
      off();
    }
    expect(updates.map((v) => v.type)).toEqual(['done']);
  });
  it('cancels image requests so a stopped generation cannot replace the next turn', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url, options: RequestInit) =>
          new Promise((_resolve, reject) => {
            options.signal?.addEventListener('abort', () =>
              reject(new DOMException('Aborted', 'AbortError'))
            );
          })
      )
    );
    const request = desktopBridge.generateImage({ ...payload, prompt: 'test', size: '1024x1024' });
    await desktopBridge.abortChatStream(payload.streamId);
    expect(await request).toMatchObject({ ok: false, aborted: true });
  });
});

import { Capacitor, CapacitorHttp } from '@capacitor/core';
import type { ConnectionTestResult, StreamEventPayload } from '../../types';
import { readCompletionStream } from '../stream';

// Unified stream listeners & abort controllers
const streamListeners = new Set<(data: StreamEventPayload) => void>();
const videoProgressListeners = new Set<
  (data: { streamId: string; progressText: string }) => void
>();
const activeControllers = new Map<string, AbortController>();

function emitStream(data: StreamEventPayload) {
  streamListeners.forEach((cb) => cb(data));
}

function emitVideoProgress(streamId: string, progressText: string) {
  videoProgressListeners.forEach((cb) => cb({ streamId, progressText }));
}

function normalizeUrl(url: string): string {
  return (url || 'https://api.gapgpt.ir/v1').trim().replace(/\/+$/, '');
}

function mapHttpStatusError(status: number, bodyText: string): string {
  let detail = '';
  try {
    const parsed = JSON.parse(bodyText);
    detail = parsed?.error?.message || parsed?.message || '';
  } catch {
    detail = bodyText.slice(0, 200);
  }
  if (status === 401) return `کلید API نامعتبر یا منقضی است (401).${detail ? `\n${detail}` : ''}`;
  if (status === 402) return `اعتبار حساب کافی نیست (402).${detail ? `\n${detail}` : ''}`;
  if (status === 403) return `دسترسی مجاز نیست (403).${detail ? `\n${detail}` : ''}`;
  if (status === 404) return `مدل یا مسیر یافت نشد (404).${detail ? `\n${detail}` : ''}`;
  if (status === 429) return `محدودیت نرخ درخواست (429).${detail ? `\n${detail}` : ''}`;
  return `خطا (کد ${status})${detail ? `: ${detail}` : ''}`;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const match = /^data:([^;]+);base64,([\s\S]+)$/.exec(dataUrl);
  const base64 = match ? match[2] : dataUrl;
  const byteString = atob(base64);
  const bytes = new Uint8Array(byteString.length);
  for (let i = 0; i < byteString.length; i++) {
    bytes[i] = byteString.charCodeAt(i);
  }
  return bytes;
}

function dataUrlToBlob(dataUrl: string, fallbackMime: string): Blob {
  const match = /^data:([^;]+);base64,([\s\S]+)$/.exec(dataUrl);
  const mime = match ? match[1] : fallbackMime;
  const bytes = dataUrlToUint8Array(dataUrl);
  return new Blob([bytes.buffer as ArrayBuffer], { type: mime });
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function extractMediaUrl(json: Record<string, unknown>): string {
  const dataArr = Array.isArray(json?.data) ? (json.data as Array<Record<string, unknown>>) : [];
  const first = dataArr[0];
  if (first) {
    if (typeof first.url === 'string' && first.url) return first.url;
    if (typeof first.b64_json === 'string' && first.b64_json) {
      return `data:image/png;base64,${first.b64_json}`;
    }
  }
  if (typeof json?.url === 'string' && json.url) return json.url;
  if (typeof json?.video_url === 'string' && json.video_url) return json.video_url;
  const output = json?.output as Record<string, unknown> | undefined;
  if (output && typeof output.url === 'string' && output.url) return output.url;
  return '';
}

export const openAIProvider = {
  async testConnection(baseUrl: string, apiKey: string): Promise<ConnectionTestResult> {
    const cleanUrl = normalizeUrl(baseUrl);
    const start = Date.now();
    try {
      const res = await fetch(`${cleanUrl}/models`, {
        signal: AbortSignal.timeout(15000),
        headers: { Authorization: `Bearer ${apiKey.trim()}` }
      });
      const latencyMs = Date.now() - start;
      const text = await res.text();
      if (!res.ok) {
        return {
          ok: false,
          latencyMs,
          status: res.status,
          error: mapHttpStatusError(res.status, text)
        };
      }
      const json = JSON.parse(text);
      const models = Array.isArray(json?.data) ? json.data.map((m: { id: string }) => m.id) : [];
      return {
        ok: true,
        latencyMs,
        status: res.status,
        modelsCount: models.length,
        availableModels: models
      };
    } catch (err) {
      if (Capacitor.isNativePlatform()) {
        try {
          const capRes = await CapacitorHttp.get({
            url: `${cleanUrl}/models`,
            headers: { Authorization: `Bearer ${apiKey.trim()}` }
          });
          const latencyMs = Date.now() - start;
          if (capRes.status < 200 || capRes.status >= 300) {
            return {
              ok: false,
              latencyMs,
              status: capRes.status,
              error: mapHttpStatusError(capRes.status, JSON.stringify(capRes.data || ''))
            };
          }
          const models = Array.isArray(capRes.data?.data)
            ? capRes.data.data.map((m: { id: string }) => m.id)
            : [];
          return {
            ok: true,
            latencyMs,
            status: capRes.status,
            modelsCount: models.length,
            availableModels: models
          };
        } catch (capErr) {
          return {
            ok: false,
            latencyMs: Date.now() - start,
            error: capErr instanceof Error ? capErr.message : String(capErr)
          };
        }
      }
      return {
        ok: false,
        latencyMs: Date.now() - start,
        error: err instanceof Error ? err.message : String(err)
      };
    }
  },

  onChatStreamEvent(callback: (data: StreamEventPayload) => void): () => void {
    streamListeners.add(callback);
    return () => {
      streamListeners.delete(callback);
    };
  },

  async startChatStream(payload: {
    streamId: string;
    baseUrl: string;
    apiKey: string;
    model: string;
    messages: unknown[];
    temperature: number;
    maxTokens: number;
    stream: boolean;
  }) {
    const cleanUrl = normalizeUrl(payload.baseUrl);
    const controller = new AbortController();
    activeControllers.set(payload.streamId, controller);

    let responseStarted = false;
    try {
      const res = await fetch(`${cleanUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${payload.apiKey.trim()}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: payload.model,
          messages: payload.messages,
          temperature: payload.temperature,
          max_tokens: payload.maxTokens,
          stream: payload.stream,
          ...(payload.stream ? { stream_options: { include_usage: true } } : {})
        }),
        signal: controller.signal
      });

      if (!res.ok) {
        const errText = await res.text();
        emitStream({
          streamId: payload.streamId,
          type: 'error',
          error: mapHttpStatusError(res.status, errText)
        });
        return { ok: false };
      }

      responseStarted = true;
      if (
        !payload.stream ||
        !res.body ||
        res.headers.get('content-type')?.includes('application/json')
      ) {
        const json = await res.json();
        const content = json?.choices?.[0]?.message?.content || '';
        const usage = json?.usage
          ? {
              promptTokens: json.usage.prompt_tokens,
              completionTokens: json.usage.completion_tokens,
              totalTokens: json.usage.total_tokens
            }
          : undefined;
        if (content) emitStream({ streamId: payload.streamId, type: 'delta', content });
        emitStream({ streamId: payload.streamId, type: 'done', usage });
        return { ok: true };
      }

      await readCompletionStream(res.body, (update) =>
        emitStream({ ...update, streamId: payload.streamId })
      );
      return { ok: true };
    } catch (err) {
      if (controller.signal.aborted) {
        emitStream({ streamId: payload.streamId, type: 'done' });
        return { ok: true, aborted: true };
      }
      if (Capacitor.isNativePlatform() && !responseStarted) {
        try {
          const capRes = await CapacitorHttp.post({
            url: `${cleanUrl}/chat/completions`,
            headers: {
              Authorization: `Bearer ${payload.apiKey.trim()}`,
              'Content-Type': 'application/json'
            },
            data: {
              model: payload.model,
              messages: payload.messages,
              temperature: payload.temperature,
              max_tokens: payload.maxTokens,
              stream: false
            }
          });
          if (capRes.status < 200 || capRes.status >= 300) {
            emitStream({
              streamId: payload.streamId,
              type: 'error',
              error: mapHttpStatusError(capRes.status, JSON.stringify(capRes.data || ''))
            });
            return { ok: false };
          }
          if (controller.signal.aborted) return { ok: true, aborted: true };
          const content = capRes.data?.choices?.[0]?.message?.content || '';
          const usage = capRes.data?.usage
            ? {
                promptTokens: capRes.data.usage.prompt_tokens,
                completionTokens: capRes.data.usage.completion_tokens,
                totalTokens: capRes.data.usage.total_tokens
              }
            : undefined;
          if (content) emitStream({ streamId: payload.streamId, type: 'delta', content });
          emitStream({ streamId: payload.streamId, type: 'done', usage });
          return { ok: true };
        } catch (capErr) {
          if (controller.signal.aborted) return { ok: true, aborted: true };
          emitStream({
            streamId: payload.streamId,
            type: 'error',
            error: capErr instanceof Error ? capErr.message : String(capErr)
          });
          return { ok: false };
        }
      }

      emitStream({
        streamId: payload.streamId,
        type: 'error',
        error: err instanceof Error ? err.message : String(err)
      });
      return { ok: false };
    } finally {
      activeControllers.delete(payload.streamId);
    }
  },

  async abortChatStream(streamId: string) {
    const ctrl = activeControllers.get(streamId);
    if (ctrl) {
      ctrl.abort();
      activeControllers.delete(streamId);
      return { ok: true };
    }
    return { ok: false };
  },

  async generateImage(payload: {
    streamId?: string;
    baseUrl: string;
    apiKey: string;
    model: string;
    prompt: string;
    size: string;
    referenceImages?: Array<{ name: string; mimeType: string; data: string }>;
  }) {
    const cleanUrl = normalizeUrl(payload.baseUrl);
    const controller = new AbortController();
    const requestId = payload.streamId || crypto.randomUUID();
    activeControllers.set(requestId, controller);
    const refs = payload.referenceImages || [];
    try {
      let res: Response;
      if (refs.length > 0) {
        const form = new FormData();
        form.append('model', payload.model);
        form.append('prompt', payload.prompt || 'Edit image');
        if (payload.size) form.append('size', payload.size);
        refs.forEach((r, idx) => {
          const blob = dataUrlToBlob(r.data, r.mimeType || 'image/png');
          form.append(refs.length > 1 ? 'image[]' : 'image', blob, r.name || `ref-${idx + 1}.png`);
        });
        res = await fetch(`${cleanUrl}/images/edits`, {
          method: 'POST',
          signal: controller.signal,
          headers: { Authorization: `Bearer ${payload.apiKey.trim()}` },
          body: form
        });
        if (res.status === 404 || res.status === 405) {
          res = await fetch(`${cleanUrl}/images/generations`, {
            method: 'POST',
            signal: controller.signal,
            headers: {
              Authorization: `Bearer ${payload.apiKey.trim()}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              model: payload.model,
              prompt: payload.prompt,
              size: payload.size || '1024x1024',
              image: refs[0].data,
              image_url: refs[0].data
            })
          });
        }
      } else {
        res = await fetch(`${cleanUrl}/images/generations`, {
          method: 'POST',
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${payload.apiKey.trim()}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: payload.model,
            prompt: payload.prompt,
            size: payload.size || '1024x1024'
          })
        });
      }

      const text = await res.text();
      if (!res.ok) return { ok: false, error: mapHttpStatusError(res.status, text) };
      const url = extractMediaUrl(JSON.parse(text));
      return url ? { ok: true, url } : { ok: false, error: 'تصویری از API بازگردانده نشد.' };
    } catch (err) {
      if (controller.signal.aborted) return { ok: false, aborted: true };
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    } finally {
      activeControllers.delete(requestId);
    }
  },

  async generateVideo(payload: {
    streamId: string;
    baseUrl: string;
    apiKey: string;
    model: string;
    prompt: string;
    size: string;
    seconds: string;
    referenceMedia?: { name: string; type: 'image' | 'video'; mimeType: string; data: string };
  }) {
    const cleanUrl = normalizeUrl(payload.baseUrl);
    const controller = new AbortController();
    activeControllers.set(payload.streamId, controller);

    try {
      emitVideoProgress(payload.streamId, 'در حال ارسال درخواست تولید ویدیو...');
      let res: Response;
      if (payload.referenceMedia) {
        const form = new FormData();
        form.append('model', payload.model);
        form.append('prompt', payload.prompt || 'Generate video');
        if (payload.size) form.append('size', payload.size);
        if (payload.seconds) form.append('seconds', payload.seconds);
        const blob = dataUrlToBlob(payload.referenceMedia.data, payload.referenceMedia.mimeType);
        form.append('input_reference', blob, payload.referenceMedia.name);
        res = await fetch(`${cleanUrl}/videos`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${payload.apiKey.trim()}` },
          body: form,
          signal: controller.signal
        });
      } else {
        res = await fetch(`${cleanUrl}/videos`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${payload.apiKey.trim()}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: payload.model,
            prompt: payload.prompt,
            size: payload.size || '1280x720',
            seconds: payload.seconds || '4'
          }),
          signal: controller.signal
        });
      }

      const text = await res.text();
      if (!res.ok) return { ok: false, error: mapHttpStatusError(res.status, text) };
      const json = JSON.parse(text) as Record<string, unknown>;
      const directUrl = extractMediaUrl(json);
      if (directUrl) return { ok: true, url: directUrl };

      const jobId = typeof json?.id === 'string' ? json.id : '';
      if (!jobId) return { ok: false, error: 'پاسخ معتبری برای تولید ویدیو دریافت نشد.' };

      for (let i = 0; i < 60; i++) {
        if (controller.signal.aborted) return { ok: false, aborted: true, error: 'متوقف شد.' };
        await new Promise((r) => setTimeout(r, 4000));
        const stRes = await fetch(`${cleanUrl}/videos/${encodeURIComponent(jobId)}`, {
          headers: { Authorization: `Bearer ${payload.apiKey.trim()}` },
          signal: controller.signal
        });
        if (!stRes.ok)
          return { ok: false, error: mapHttpStatusError(stRes.status, await stRes.text()) };
        const job = (await stRes.json()) as Record<string, unknown>;
        const status = String(job?.status || '').toLowerCase();
        emitVideoProgress(payload.streamId, `در حال پردازش ویدیو (${status})...`);
        if (status === 'completed' || status === 'succeeded' || status === 'done') {
          const readyUrl = extractMediaUrl(job);
          if (readyUrl) return { ok: true, url: readyUrl };
          const cRes = await fetch(`${cleanUrl}/videos/${encodeURIComponent(jobId)}/content`, {
            headers: { Authorization: `Bearer ${payload.apiKey.trim()}` },
            signal: controller.signal
          });
          if (!cRes.ok) return { ok: false, error: 'دریافت ویدیو ناموفق بود.' };
          const b64 = arrayBufferToBase64(await cRes.arrayBuffer());
          return { ok: true, url: `data:video/mp4;base64,${b64}` };
        }
        if (status === 'failed' || status === 'error') {
          return { ok: false, error: 'تولید ویدیو با خطا متوقف شد.' };
        }
      }
      return { ok: false, error: 'زمان انتظار تولید ویدیو تمام شد.' };
    } catch (err) {
      if (controller.signal.aborted) return { ok: false, aborted: true };
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    } finally {
      activeControllers.delete(payload.streamId);
    }
  },

  onVideoProgress(
    callback: (data: { streamId: string; progressText: string }) => void
  ): () => void {
    videoProgressListeners.add(callback);
    return () => {
      videoProgressListeners.delete(callback);
    };
  },

  async transcribeAudio(payload: {
    streamId?: string;
    baseUrl: string;
    apiKey: string;
    model: string;
    audio: { name: string; mimeType: string; data: string };
    language?: string;
    prompt?: string;
  }) {
    const cleanUrl = normalizeUrl(payload.baseUrl);
    const controller = new AbortController();
    const requestId = payload.streamId || crypto.randomUUID();
    activeControllers.set(requestId, controller);
    try {
      const form = new FormData();
      form.append(
        'file',
        dataUrlToBlob(payload.audio.data, payload.audio.mimeType),
        payload.audio.name
      );
      form.append('model', payload.model || 'whisper-1');
      if (payload.language && payload.language !== 'auto')
        form.append('language', payload.language);
      if (payload.prompt?.trim()) form.append('prompt', payload.prompt.trim());

      const res = await fetch(`${cleanUrl}/audio/transcriptions`, {
        method: 'POST',
        signal: controller.signal,
        headers: { Authorization: `Bearer ${payload.apiKey.trim()}` },
        body: form
      });
      const text = await res.text();
      if (!res.ok) return { ok: false, error: mapHttpStatusError(res.status, text) };
      try {
        const json = JSON.parse(text) as { text?: string };
        return { ok: true, text: json.text ?? text };
      } catch {
        return { ok: true, text };
      }
    } catch (err) {
      if (controller.signal.aborted) return { ok: false, aborted: true };
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    } finally {
      activeControllers.delete(requestId);
    }
  },

  async textToSpeech(payload: {
    streamId?: string;
    baseUrl: string;
    apiKey: string;
    model: string;
    input: string;
    voice: string;
    format: string;
  }) {
    const cleanUrl = normalizeUrl(payload.baseUrl);
    const controller = new AbortController();
    const requestId = payload.streamId || crypto.randomUUID();
    activeControllers.set(requestId, controller);
    try {
      const res = await fetch(`${cleanUrl}/audio/speech`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${payload.apiKey.trim()}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: payload.model || 'tts-1',
          input: payload.input,
          voice: payload.voice || 'alloy',
          response_format: payload.format || 'mp3'
        })
      });
      if (!res.ok) return { ok: false, error: mapHttpStatusError(res.status, await res.text()) };
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const url = extractMediaUrl(await res.json());
        return url ? { ok: true, url } : { ok: false, error: 'فایل صوتی دریافت نشد.' };
      }
      const b64 = arrayBufferToBase64(await res.arrayBuffer());
      const mime = ct.startsWith('audio/') ? ct.split(';')[0] : 'audio/mpeg';
      return { ok: true, url: `data:${mime};base64,${b64}` };
    } catch (err) {
      if (controller.signal.aborted) return { ok: false, aborted: true };
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    } finally {
      activeControllers.delete(requestId);
    }
  },

  async createEmbedding(payload: {
    streamId?: string;
    baseUrl: string;
    apiKey: string;
    model: string;
    input: string;
  }): Promise<{
    ok: boolean;
    aborted?: boolean;
    dimensions?: number;
    vector?: number[];
    totalTokens?: number;
    error?: string;
  }> {
    const cleanUrl = normalizeUrl(payload.baseUrl);
    const controller = new AbortController();
    const requestId = payload.streamId || crypto.randomUUID();
    activeControllers.set(requestId, controller);
    try {
      const res = await fetch(`${cleanUrl}/embeddings`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${payload.apiKey.trim()}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: payload.model || 'text-embedding-3-small',
          input: payload.input
        })
      });
      const text = await res.text();
      if (!res.ok) return { ok: false, error: mapHttpStatusError(res.status, text) };
      const json = JSON.parse(text);
      const vector = json?.data?.[0]?.embedding;
      if (!Array.isArray(vector)) return { ok: false, error: 'بردار نامعتبر است.' };
      return {
        ok: true,
        dimensions: vector.length,
        vector,
        totalTokens: json?.usage?.total_tokens
      };
    } catch (err) {
      if (controller.signal.aborted) return { ok: false, aborted: true };
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    } finally {
      activeControllers.delete(requestId);
    }
  }
};

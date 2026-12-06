import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { AppSettings, ChatSession, ConnectionTestResult, Language, SkillItem, StreamEventPayload } from '../types';
import { DEFAULT_APP_SETTINGS, DEFAULT_SKILLS } from '../constants/models';

function mergeBuiltInSkills(savedSkills?: SkillItem[]): SkillItem[] {
  if (!Array.isArray(savedSkills) || savedSkills.length === 0) {
    return DEFAULT_SKILLS;
  }
  const existingIds = new Set(savedSkills.map((s) => s.id));
  const missingBuiltIns = DEFAULT_SKILLS.filter((s) => !existingIds.has(s.id));
  return [...savedSkills, ...missingBuiltIns];
}

interface MeliElectronApi {
  setTheme: (theme: 'dark' | 'light') => Promise<void>;
  setFullscreen: (fullscreen?: boolean) => Promise<boolean>;
  isFullscreen: () => Promise<boolean>;
  getSettings: () => Promise<AppSettings>;
  saveSettings: (settings: AppSettings) => Promise<{ ok: boolean }>;
  loadChats: () => Promise<ChatSession[]>;
  saveChats: (chats: ChatSession[]) => Promise<{ ok: boolean }>;
  testConnection: (args: { baseUrl: string; apiKey: string }) => Promise<ConnectionTestResult>;
  startChatStream: (payload: {
    streamId: string;
    baseUrl: string;
    apiKey: string;
    model: string;
    messages: unknown[];
    temperature: number;
    maxTokens: number;
    stream: boolean;
  }) => Promise<{ ok: boolean; aborted?: boolean }>;
  abortChatStream: (streamId: string) => Promise<{ ok: boolean }>;
  onChatStreamEvent: (callback: (data: StreamEventPayload) => void) => () => void;
  generateImage: (payload: {
    baseUrl: string;
    apiKey: string;
    model: string;
    prompt: string;
    size: string;
    referenceImages?: Array<{ name: string; mimeType: string; data: string }>;
  }) => Promise<{ ok: boolean; url?: string; error?: string }>;
  generateVideo: (payload: {
    streamId: string;
    baseUrl: string;
    apiKey: string;
    model: string;
    prompt: string;
    size: string;
    seconds: string;
    referenceMedia?: { name: string; type: 'image' | 'video'; mimeType: string; data: string };
  }) => Promise<{ ok: boolean; url?: string; error?: string; aborted?: boolean }>;
  onVideoProgress: (callback: (data: { streamId: string; progressText: string }) => void) => () => void;
  transcribeAudio: (payload: {
    baseUrl: string;
    apiKey: string;
    model: string;
    audio: { name: string; mimeType: string; data: string };
    language?: string;
    prompt?: string;
  }) => Promise<{ ok: boolean; text?: string; error?: string }>;
  textToSpeech: (payload: {
    baseUrl: string;
    apiKey: string;
    model: string;
    input: string;
    voice: string;
    format: string;
  }) => Promise<{ ok: boolean; url?: string; error?: string }>;
  createEmbedding: (payload: {
    baseUrl: string;
    apiKey: string;
    model: string;
    input: string;
  }) => Promise<{ ok: boolean; dimensions?: number; vector?: number[]; totalTokens?: number; error?: string }>;
  saveImage: (payload: { url: string; defaultName?: string }) => Promise<{ ok: boolean; filePath?: string; error?: string; canceled?: boolean }>;
  saveVideo: (payload: { url: string; defaultName?: string }) => Promise<{ ok: boolean; filePath?: string; error?: string; canceled?: boolean }>;
  saveAudio: (payload: { url: string; defaultName?: string }) => Promise<{ ok: boolean; filePath?: string; error?: string; canceled?: boolean }>;
  exportFile: (payload: {
    content: string;
    defaultName: string;
    filters: Array<{ name: string; extensions: string[] }>;
  }) => Promise<{ ok: boolean; filePath?: string; canceled?: boolean }>;
  openExternal: (url: string) => Promise<void>;
}

declare global {
  interface Window {
    meliApi?: MeliElectronApi;
  }
}

const SETTINGS_STORAGE_KEY = 'meligpt_settings_v1';
const CHATS_STORAGE_KEY = 'meligpt_chats_v1';

export const isElectron = () => typeof window !== 'undefined' && Boolean(window.meliApi);

// Web / Android fallback stream listeners & abort controllers
const webStreamListeners = new Set<(data: StreamEventPayload) => void>();
const webVideoProgressListeners = new Set<(data: { streamId: string; progressText: string }) => void>();
const webActiveControllers = new Map<string, AbortController>();

function emitWebStream(data: StreamEventPayload) {
  webStreamListeners.forEach((cb) => cb(data));
}

function emitWebVideoProgress(streamId: string, progressText: string) {
  webVideoProgressListeners.forEach((cb) => cb({ streamId, progressText }));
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

function dataUrlToBlob(dataUrl: string, fallbackMime: string): Blob {
  const match = /^data:([^;]+);base64,([\s\S]+)$/.exec(dataUrl);
  const mime = match ? match[1] : fallbackMime;
  const base64 = match ? match[2] : dataUrl;
  const byteString = atob(base64);
  const bytes = new Uint8Array(byteString.length);
  for (let i = 0; i < byteString.length; i++) {
    bytes[i] = byteString.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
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

function triggerWebDownload(urlOrBlob: string, filename: string) {
  const a = document.createElement('a');
  a.href = urlOrBlob;
  a.download = filename;
  a.target = '_blank';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export const desktopBridge = {
  async setTheme(theme: 'dark' | 'light') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    if (window.meliApi) {
      await window.meliApi.setTheme(theme);
    }
  },

  async setFullscreen(fullscreen?: boolean, targetEl?: HTMLElement | null): Promise<boolean> {
    if (window.meliApi) {
      return window.meliApi.setFullscreen(fullscreen);
    }
    try {
      const currentlyFs = Boolean(document.fullscreenElement);
      const wantFs = typeof fullscreen === 'boolean' ? fullscreen : !currentlyFs;
      if (wantFs && !currentlyFs) {
        await (targetEl || document.documentElement).requestFullscreen();
        return true;
      }
      if (!wantFs && currentlyFs) {
        await document.exitFullscreen();
        return false;
      }
      return currentlyFs;
    } catch {
      return false;
    }
  },

  async isFullscreen(): Promise<boolean> {
    if (window.meliApi) {
      return window.meliApi.isFullscreen();
    }
    return Boolean(document.fullscreenElement);
  },

  setLanguage(lang: Language) {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  },

  async getSettings(): Promise<AppSettings> {
    if (window.meliApi) {
      const data = await window.meliApi.getSettings();
      const mergedSkills = mergeBuiltInSkills(data?.skills);
      return {
        ...DEFAULT_APP_SETTINGS,
        ...data,
        skills: mergedSkills,
        cachedModels: data?.cachedModels || [],
        favoriteModels: data?.favoriteModels?.length
          ? data.favoriteModels
          : DEFAULT_APP_SETTINGS.favoriteModels
      };
    }
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_APP_SETTINGS,
          ...parsed,
          skills: mergeBuiltInSkills(parsed?.skills)
        };
      }
    } catch {
      // Ignore storage error
    }
    return DEFAULT_APP_SETTINGS;
  },

  async saveSettings(settings: AppSettings): Promise<void> {
    if (window.meliApi) {
      await window.meliApi.saveSettings(settings);
      return;
    }
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  },

  async loadChats(): Promise<ChatSession[]> {
    if (window.meliApi) {
      const chats = await window.meliApi.loadChats();
      return Array.isArray(chats) ? chats : [];
    }
    try {
      const raw = localStorage.getItem(CHATS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as ChatSession[]) : [];
    } catch {
      return [];
    }
  },

  async saveChats(chats: ChatSession[]): Promise<void> {
    if (window.meliApi) {
      await window.meliApi.saveChats(chats);
      return;
    }
    try {
      localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(chats));
    } catch {
      // Handle localStorage quota gracefully if large media stored
    }
  },

  async testConnection(baseUrl: string, apiKey: string): Promise<ConnectionTestResult> {
    if (window.meliApi) {
      return window.meliApi.testConnection({ baseUrl, apiKey });
    }
    const cleanUrl = normalizeUrl(baseUrl);
    const start = Date.now();
    try {
      const res = await fetch(`${cleanUrl}/models`, {
        headers: { Authorization: `Bearer ${apiKey.trim()}` }
      });
      const latencyMs = Date.now() - start;
      const text = await res.text();
      if (!res.ok) {
        return { ok: false, latencyMs, status: res.status, error: mapHttpStatusError(res.status, text) };
      }
      const json = JSON.parse(text);
      const models = Array.isArray(json?.data) ? json.data.map((m: { id: string }) => m.id) : [];
      return { ok: true, latencyMs, status: res.status, modelsCount: models.length, availableModels: models };
    } catch (err) {
      // On Android Capacitor, fallback to native CapacitorHttp if WebView CORS blocks fetch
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
          return { ok: true, latencyMs, status: capRes.status, modelsCount: models.length, availableModels: models };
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
    if (window.meliApi) {
      return window.meliApi.onChatStreamEvent(callback);
    }
    webStreamListeners.add(callback);
    return () => {
      webStreamListeners.delete(callback);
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
    if (window.meliApi) {
      return window.meliApi.startChatStream(payload);
    }

    const cleanUrl = normalizeUrl(payload.baseUrl);
    const controller = new AbortController();
    webActiveControllers.set(payload.streamId, controller);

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
        emitWebStream({ streamId: payload.streamId, type: 'error', error: mapHttpStatusError(res.status, errText) });
        return { ok: false };
      }

      if (!payload.stream || !res.body) {
        const json = await res.json();
        const content = json?.choices?.[0]?.message?.content || '';
        const usage = json?.usage
          ? {
              promptTokens: json.usage.prompt_tokens,
              completionTokens: json.usage.completion_tokens,
              totalTokens: json.usage.total_tokens
            }
          : undefined;
        if (content) emitWebStream({ streamId: payload.streamId, type: 'delta', content });
        emitWebStream({ streamId: payload.streamId, type: 'done', usage });
        return { ok: true };
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let usage: StreamEventPayload['usage'];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data:')) continue;
          const dataStr = trimmed.slice(5).trim();
          if (dataStr === '[DONE]') {
            emitWebStream({ streamId: payload.streamId, type: 'done', usage });
            return { ok: true };
          }
          try {
            const parsed = JSON.parse(dataStr);
            if (parsed?.error) {
              emitWebStream({ streamId: payload.streamId, type: 'error', error: parsed.error.message });
              return { ok: false };
            }
            if (parsed?.usage) {
              usage = {
                promptTokens: parsed.usage.prompt_tokens,
                completionTokens: parsed.usage.completion_tokens,
                totalTokens: parsed.usage.total_tokens
              };
            }
            const delta = parsed?.choices?.[0]?.delta;
            const textChunk = delta?.content ?? delta?.reasoning_content ?? '';
            if (textChunk) {
              emitWebStream({ streamId: payload.streamId, type: 'delta', content: textChunk });
            }
          } catch {
            // Ignore partial JSON chunk
          }
        }
      }

      emitWebStream({ streamId: payload.streamId, type: 'done', usage });
      return { ok: true };
    } catch (err) {
      if (controller.signal.aborted) {
        emitWebStream({ streamId: payload.streamId, type: 'done' });
        return { ok: true, aborted: true };
      }
      // Native Android CapacitorHttp fallback if WebView fetch was blocked by CORS
      if (Capacitor.isNativePlatform()) {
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
            emitWebStream({
              streamId: payload.streamId,
              type: 'error',
              error: mapHttpStatusError(capRes.status, JSON.stringify(capRes.data || ''))
            });
            return { ok: false };
          }
          const content = capRes.data?.choices?.[0]?.message?.content || '';
          const usage = capRes.data?.usage
            ? {
                promptTokens: capRes.data.usage.prompt_tokens,
                completionTokens: capRes.data.usage.completion_tokens,
                totalTokens: capRes.data.usage.total_tokens
              }
            : undefined;
          if (content) emitWebStream({ streamId: payload.streamId, type: 'delta', content });
          emitWebStream({ streamId: payload.streamId, type: 'done', usage });
          return { ok: true };
        } catch (capErr) {
          emitWebStream({
            streamId: payload.streamId,
            type: 'error',
            error: capErr instanceof Error ? capErr.message : String(capErr)
          });
          return { ok: false };
        }
      }

      emitWebStream({
        streamId: payload.streamId,
        type: 'error',
        error: err instanceof Error ? err.message : String(err)
      });
      return { ok: false };
    } finally {
      webActiveControllers.delete(payload.streamId);
    }
  },

  async abortChatStream(streamId: string) {
    if (window.meliApi) {
      return window.meliApi.abortChatStream(streamId);
    }
    const ctrl = webActiveControllers.get(streamId);
    if (ctrl) {
      ctrl.abort();
      webActiveControllers.delete(streamId);
      return { ok: true };
    }
    return { ok: false };
  },

  async generateImage(payload: {
    baseUrl: string;
    apiKey: string;
    model: string;
    prompt: string;
    size: string;
    referenceImages?: Array<{ name: string; mimeType: string; data: string }>;
  }) {
    if (window.meliApi) {
      return window.meliApi.generateImage(payload);
    }

    const cleanUrl = normalizeUrl(payload.baseUrl);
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
          headers: { Authorization: `Bearer ${payload.apiKey.trim()}` },
          body: form
        });
        if (res.status === 404 || res.status === 405) {
          res = await fetch(`${cleanUrl}/images/generations`, {
            method: 'POST',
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
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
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
    if (window.meliApi) {
      return window.meliApi.generateVideo(payload);
    }

    const cleanUrl = normalizeUrl(payload.baseUrl);
    const controller = new AbortController();
    webActiveControllers.set(payload.streamId, controller);

    try {
      emitWebVideoProgress(payload.streamId, 'در حال ارسال درخواست تولید ویدیو...');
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
        if (!stRes.ok) return { ok: false, error: mapHttpStatusError(stRes.status, await stRes.text()) };
        const job = (await stRes.json()) as Record<string, unknown>;
        const status = String(job?.status || '').toLowerCase();
        emitWebVideoProgress(payload.streamId, `در حال پردازش ویدیو (${status})...`);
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
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    } finally {
      webActiveControllers.delete(payload.streamId);
    }
  },

  onVideoProgress(callback: (data: { streamId: string; progressText: string }) => void): () => void {
    if (window.meliApi) {
      return window.meliApi.onVideoProgress(callback);
    }
    webVideoProgressListeners.add(callback);
    return () => {
      webVideoProgressListeners.delete(callback);
    };
  },

  async saveImage(url: string, defaultName?: string) {
    if (window.meliApi) {
      return window.meliApi.saveImage({ url, defaultName });
    }
    triggerWebDownload(url, defaultName || 'meligpt-image.png');
    return { ok: true };
  },

  async saveVideo(url: string, defaultName?: string) {
    if (window.meliApi) {
      return window.meliApi.saveVideo({ url, defaultName });
    }
    triggerWebDownload(url, defaultName || 'meligpt-video.mp4');
    return { ok: true };
  },

  async saveAudio(url: string, defaultName?: string) {
    if (window.meliApi) {
      return window.meliApi.saveAudio({ url, defaultName });
    }
    triggerWebDownload(url, defaultName || 'meligpt-audio.mp3');
    return { ok: true };
  },

  async transcribeAudio(payload: {
    baseUrl: string;
    apiKey: string;
    model: string;
    audio: { name: string; mimeType: string; data: string };
    language?: string;
    prompt?: string;
  }) {
    if (window.meliApi) {
      return window.meliApi.transcribeAudio(payload);
    }
    const cleanUrl = normalizeUrl(payload.baseUrl);
    try {
      const form = new FormData();
      form.append('file', dataUrlToBlob(payload.audio.data, payload.audio.mimeType), payload.audio.name);
      form.append('model', payload.model || 'whisper-1');
      if (payload.language && payload.language !== 'auto') form.append('language', payload.language);
      if (payload.prompt?.trim()) form.append('prompt', payload.prompt.trim());

      const res = await fetch(`${cleanUrl}/audio/transcriptions`, {
        method: 'POST',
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
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  },

  async textToSpeech(payload: {
    baseUrl: string;
    apiKey: string;
    model: string;
    input: string;
    voice: string;
    format: string;
  }) {
    if (window.meliApi) {
      return window.meliApi.textToSpeech(payload);
    }
    const cleanUrl = normalizeUrl(payload.baseUrl);
    try {
      const res = await fetch(`${cleanUrl}/audio/speech`, {
        method: 'POST',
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
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  },

  async createEmbedding(payload: {
    baseUrl: string;
    apiKey: string;
    model: string;
    input: string;
  }): Promise<{
    ok: boolean;
    dimensions?: number;
    vector?: number[];
    totalTokens?: number;
    error?: string;
  }> {
    if (window.meliApi) {
      return window.meliApi.createEmbedding(payload);
    }
    const cleanUrl = normalizeUrl(payload.baseUrl);
    try {
      const res = await fetch(`${cleanUrl}/embeddings`, {
        method: 'POST',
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
      return { ok: true, dimensions: vector.length, vector, totalTokens: json?.usage?.total_tokens };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  },

  async exportFile(content: string, defaultName: string, filters: Array<{ name: string; extensions: string[] }>) {
    if (window.meliApi) {
      return window.meliApi.exportFile({ content, defaultName, filters });
    }
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    triggerWebDownload(url, defaultName);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true };
  },

  async openExternal(url: string) {
    if (window.meliApi) {
      await window.meliApi.openExternal(url);
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  }
};

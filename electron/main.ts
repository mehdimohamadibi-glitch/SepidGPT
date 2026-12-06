import { app, BrowserWindow, dialog, ipcMain, safeStorage, shell } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';

interface StoredSkill {
  id: string;
  name: string;
  nameEn?: string;
  description: string;
  descriptionEn?: string;
  prompt: string;
  builtIn?: boolean;
}

interface StoredSettings {
  encryptedApiKey?: string;
  plainApiKey?: string;
  baseUrl: string;
  endpointPreset: 'national' | 'cdn' | 'custom';
  selectedModel: string;
  selectedImageModel?: string;
  selectedVideoModel?: string;
  selectedSttModel?: string;
  selectedTtsModel?: string;
  selectedEmbeddingModel?: string;
  customModels: string[];
  cachedModels: string[];
  favoriteModels: string[];
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  theme: 'dark' | 'light';
  language: 'fa' | 'en';
  streamEnabled: boolean;
  sendOnEnter: boolean;
  memoryEnabled?: boolean;
  memoryLimit?: number;
  profiles?: Array<{
    id: string;
    name: string;
    encryptedKey?: string;
    plainKey?: string;
    baseUrl: string;
  }>;
  activeProfileId?: string;
  skills?: StoredSkill[];
  activeSkillIds?: string[];
}

const OLD_DEFAULT_PROMPTS = new Set([
  'شما یک دستیار هوش مصنوعی دقیق، خوش‌برخورد و حرفه‌ای هستید. به زبان فارسی روان، ساختاریافته و با مثال‌های کاربردی پاسخ دهید، مگر اینکه کاربر زبان دیگری بخواهد.',
  'شما یک دستیار هوش مصنوعی دقیق، خوش‌برخورد و حرفه‌ای هستید. به زبان کاربر (فارسی یا انگلیسی) روان، ساختاریافته و شفاف پاسخ دهید.',
  'شما یک دستیار هوش مصنوعی دقیق، خوش‌برخورد و حرفه‌ای هستید. به زبان کاربر (فارسی روان یا انگلیسی) ساختاریافته و با باکس‌بندی منظم پاسخ دهید. در مسائل ریاضی، علمی و چندمرحله‌ای: برای هر بخش از تیتر (###) استفاده کنید، مراحل حل را در خطوط مجزا بنویسید، هر فرمول یا معادله محاسباتی را در خط جداگانه با $$...$$ قرار دهید (نه چسبیده وسط جمله)، و پاسخ نهایی را در یک باکس نقل‌قول (> **پاسخ نهایی:** ...) بیاورید.'
]);

const IMPROVED_DEFAULT_PROMPT =
  'شما یک دستیار هوش مصنوعی دقیق، خوش‌برخورد و حرفه‌ای هستید. به زبان کاربر (فارسی روان یا انگلیسی) ساختاریافته و با باکس‌بندی منظم پاسخ دهید. در مسائل ریاضی، علمی و مهندسی: برای هر بخش از تیتر (###) استفاده کنید، مراحل حل را در خطوط مجزا بنویسید، هر فرمول یا معادله محاسباتی را در خط جداگانه با $$...$$ قرار دهید، مقایسه‌ها را با جدول Markdown استاندارد بنویسید، و برای رسم مدارهای الکتریکی یا دیاگرام‌ها از یک بلوک ```svg تمیز با viewBox استاندارد و خطوط تیره (#111827) و برچسب قطعات یا بلوک ```mermaid استفاده کنید.';

const DEFAULT_SETTINGS: StoredSettings = {
  baseUrl: 'https://api.gapgpt.ir/v1',
  endpointPreset: 'national',
  selectedModel: 'gpt-4o',
  selectedImageModel: 'gpt-image-2',
  selectedVideoModel: 'sora-2',
  selectedSttModel: 'whisper-1',
  selectedTtsModel: 'tts-1',
  selectedEmbeddingModel: 'text-embedding-3-small',
  customModels: [],
  cachedModels: [],
  favoriteModels: ['gpt-4o', 'claude-sonnet-4-6', 'gemini-2.5-pro'],
  systemPrompt: IMPROVED_DEFAULT_PROMPT,
  temperature: 0.7,
  maxTokens: 4096,
  theme: 'dark',
  language: 'fa',
  streamEnabled: true,
  sendOnEnter: true,
  memoryEnabled: true,
  memoryLimit: 0,
  profiles: [],
  activeProfileId: '',
  skills: [],
  activeSkillIds: []
};

let mainWindow: BrowserWindow | null = null;
const activeStreams = new Map<string, AbortController>();
const writeLocks = new Map<string, Promise<void>>();

function getDataPaths() {
  const dir = app.getPath('userData');
  return {
    settingsPath: path.join(dir, 'settings.json'),
    chatsPath: path.join(dir, 'chats.json')
  };
}

function encryptSecret(secret: string): { encrypted?: string; plain?: string } {
  if (!secret) return {};
  try {
    if (safeStorage.isEncryptionAvailable()) {
      return { encrypted: safeStorage.encryptString(secret).toString('base64') };
    }
  } catch {
    // Fallback below if OS keyring unavailable
  }
  return { plain: secret };
}

function decryptSecret(encrypted?: string, plain?: string): string {
  if (encrypted) {
    try {
      if (safeStorage.isEncryptionAvailable()) {
        return safeStorage.decryptString(Buffer.from(encrypted, 'base64'));
      }
    } catch {
      // Ignore decryption errors
    }
  }
  return plain || '';
}

async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJsonAtomic(filePath: string, data: unknown): Promise<void> {
  const prev = writeLocks.get(filePath) ?? Promise.resolve();
  const next = prev
    .catch(() => {})
    .then(async () => {
      const dir = path.dirname(filePath);
      await fs.mkdir(dir, { recursive: true });
      const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
      await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf-8');
      await fs.rename(tempPath, filePath);
    });
  writeLocks.set(filePath, next);
  return next;
}

function normalizeBaseUrl(url: string): string {
  const trimmed = (url || 'https://api.gapgpt.ir/v1').trim().replace(/\/+$/, '');
  return trimmed;
}

function mapHttpError(status: number, bodyText: string): string {
  let detail = '';
  try {
    const parsed = JSON.parse(bodyText);
    detail = parsed?.error?.message || parsed?.message || '';
  } catch {
    detail = bodyText.slice(0, 200);
  }

  if (status === 401) {
    return `کلید API نامعتبر یا منقضی است (401). لطفاً کلید خود را در تنظیمات بررسی کنید.${detail ? `\nجزئیات: ${detail}` : ''}`;
  }
  if (status === 402) {
    return `اعتبار حساب گپ‌جی‌پی‌تی کافی نیست (402). لطفاً موجودی خود را در پنل گپ‌جی‌پی‌تی شارژ کنید.${detail ? `\nجزئیات: ${detail}` : ''}`;
  }
  if (status === 403) {
    return `دسترسی به این مدل یا مسیر مجاز نیست (403).${detail ? `\nجزئیات: ${detail}` : ''}`;
  }
  if (status === 404) {
    return `مدل یا آدرس API یافت نشد (404). شناسه دقیق مدل را از صفحه قیمت گپ‌جی‌پی‌تی بررسی کنید.${detail ? `\nجزئیات: ${detail}` : ''}`;
  }
  if (status === 429) {
    return `محدودیت تعداد درخواست یا سهمیه (429). چند لحظه صبر کنید و دوباره تلاش کنید.${detail ? `\nجزئیات: ${detail}` : ''}`;
  }
  if (status >= 500) {
    return `خطای موقت سرور (${status}). می‌توانید در تنظیمات بین سرور ملی و CDN جابه‌جا شوید.${detail ? `\nجزئیات: ${detail}` : ''}`;
  }
  return `خطا در ارتباط با API (کد ${status})${detail ? `: ${detail}` : ''}`;
}

function createWindow() {
  const isDark = true;
  mainWindow = new BrowserWindow({
    width: 1260,
    height: 820,
    minWidth: 820,
    minHeight: 600,
    icon: path.join(__dirname, '../build/icon.png'),
    backgroundColor: isDark ? '#141416' : '#f8f9fa',
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#141416',
      symbolColor: '#d4d4d8',
      height: 46
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL || (!app.isPackaged ? 'http://localhost:5173' : '');

  if (devUrl) {
    mainWindow.loadURL(devUrl).catch(() => {
      mainWindow?.loadFile(path.join(__dirname, '../dist/index.html'));
    });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Theme -> Titlebar overlay sync
ipcMain.handle('window:set-theme', (_event, theme: 'dark' | 'light') => {
  if (!mainWindow) return;
  try {
    mainWindow.setTitleBarOverlay({
      color: theme === 'dark' ? '#141416' : '#ffffff',
      symbolColor: theme === 'dark' ? '#d4d4d8' : '#3f3f46',
      height: 46
    });
  } catch {
    // Ignore on platforms where titleBarOverlay isn't supported
  }
});

ipcMain.handle('window:set-fullscreen', (_event, fullscreen?: boolean) => {
  if (!mainWindow) return false;
  const next = typeof fullscreen === 'boolean' ? fullscreen : !mainWindow.isFullScreen();
  mainWindow.setFullScreen(next);
  return mainWindow.isFullScreen();
});

ipcMain.handle('window:is-fullscreen', () => {
  return mainWindow ? mainWindow.isFullScreen() : false;
});

// Settings IPC
ipcMain.handle('settings:get', async () => {
  const { settingsPath } = getDataPaths();
  const stored = await readJsonFile<StoredSettings>(settingsPath, DEFAULT_SETTINGS);
  const merged = { ...DEFAULT_SETTINGS, ...stored };

  const profiles = (merged.profiles || []).map((p) => ({
    id: p.id,
    name: p.name,
    key: decryptSecret(p.encryptedKey, p.plainKey),
    baseUrl: p.baseUrl
  }));

  return {
    apiKey: decryptSecret(merged.encryptedApiKey, merged.plainApiKey),
    baseUrl: merged.baseUrl,
    endpointPreset: merged.endpointPreset,
    selectedModel: merged.selectedModel,
    selectedImageModel: merged.selectedImageModel || 'gpt-image-2',
    selectedVideoModel: merged.selectedVideoModel || 'sora-2',
    selectedSttModel: merged.selectedSttModel || 'whisper-1',
    selectedTtsModel: merged.selectedTtsModel || 'tts-1',
    selectedEmbeddingModel: merged.selectedEmbeddingModel || 'text-embedding-3-small',
    customModels: merged.customModels || [],
    cachedModels: merged.cachedModels || [],
    favoriteModels: merged.favoriteModels || DEFAULT_SETTINGS.favoriteModels,
    systemPrompt: OLD_DEFAULT_PROMPTS.has(merged.systemPrompt)
      ? IMPROVED_DEFAULT_PROMPT
      : merged.systemPrompt,
    temperature: merged.temperature,
    maxTokens: merged.maxTokens,
    theme: merged.theme,
    language: merged.language || 'fa',
    streamEnabled: merged.streamEnabled,
    sendOnEnter: merged.sendOnEnter,
    memoryEnabled: merged.memoryEnabled !== false,
    memoryLimit: typeof merged.memoryLimit === 'number' ? merged.memoryLimit : 0,
    profiles,
    activeProfileId: merged.activeProfileId || '',
    skills: merged.skills || [],
    activeSkillIds: merged.activeSkillIds || []
  };
});

ipcMain.handle('settings:save', async (_event, settings: {
  apiKey: string;
  baseUrl: string;
  endpointPreset: 'national' | 'cdn' | 'custom';
  selectedModel: string;
  selectedImageModel?: string;
  selectedVideoModel?: string;
  selectedSttModel?: string;
  selectedTtsModel?: string;
  selectedEmbeddingModel?: string;
  customModels: string[];
  cachedModels?: string[];
  favoriteModels?: string[];
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  theme: 'dark' | 'light';
  language?: 'fa' | 'en';
  streamEnabled: boolean;
  sendOnEnter: boolean;
  memoryEnabled?: boolean;
  memoryLimit?: number;
  profiles?: Array<{ id: string; name: string; key: string; baseUrl: string }>;
  activeProfileId?: string;
  skills?: StoredSkill[];
  activeSkillIds?: string[];
}) => {
  const { settingsPath } = getDataPaths();
  const keyEnc = encryptSecret(settings.apiKey.trim());
  const storedProfiles = (settings.profiles || []).map((p) => {
    const enc = encryptSecret(p.key.trim());
    return {
      id: p.id,
      name: p.name,
      encryptedKey: enc.encrypted,
      plainKey: enc.plain,
      baseUrl: normalizeBaseUrl(p.baseUrl)
    };
  });

  const payload: StoredSettings = {
    encryptedApiKey: keyEnc.encrypted,
    plainApiKey: keyEnc.plain,
    baseUrl: normalizeBaseUrl(settings.baseUrl),
    endpointPreset: settings.endpointPreset,
    selectedModel: settings.selectedModel,
    selectedImageModel: settings.selectedImageModel || 'gpt-image-2',
    selectedVideoModel: settings.selectedVideoModel || 'sora-2',
    selectedSttModel: settings.selectedSttModel || 'whisper-1',
    selectedTtsModel: settings.selectedTtsModel || 'tts-1',
    selectedEmbeddingModel: settings.selectedEmbeddingModel || 'text-embedding-3-small',
    customModels: settings.customModels || [],
    cachedModels: settings.cachedModels || [],
    favoriteModels: settings.favoriteModels || [],
    systemPrompt: settings.systemPrompt,
    temperature: settings.temperature,
    maxTokens: settings.maxTokens,
    theme: settings.theme,
    language: settings.language || 'fa',
    streamEnabled: settings.streamEnabled,
    sendOnEnter: settings.sendOnEnter,
    memoryEnabled: settings.memoryEnabled !== false,
    memoryLimit: typeof settings.memoryLimit === 'number' ? settings.memoryLimit : 0,
    profiles: storedProfiles,
    activeProfileId: settings.activeProfileId || '',
    skills: settings.skills || [],
    activeSkillIds: settings.activeSkillIds || []
  };

  await writeJsonAtomic(settingsPath, payload);
  return { ok: true };
});

// Chats persistence IPC
ipcMain.handle('chats:load', async () => {
  const { chatsPath } = getDataPaths();
  return readJsonFile(chatsPath, []);
});

ipcMain.handle('chats:save', async (_event, chats: unknown) => {
  const { chatsPath } = getDataPaths();
  await writeJsonAtomic(chatsPath, chats);
  return { ok: true };
});

// Connection test & models discovery
ipcMain.handle('api:test-connection', async (_event, { baseUrl, apiKey }: { baseUrl: string; apiKey: string }) => {
  const cleanUrl = normalizeBaseUrl(baseUrl);
  const start = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(`${cleanUrl}/models`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey.trim()}`,
        'Content-Type': 'application/json'
      },
      signal: controller.signal
    });
    clearTimeout(timeout);
    const latencyMs = Date.now() - start;
    const text = await res.text();

    if (!res.ok) {
      return {
        ok: false,
        latencyMs,
        status: res.status,
        error: mapHttpError(res.status, text)
      };
    }

    let availableModels: string[] = [];
    try {
      const json = JSON.parse(text);
      if (Array.isArray(json?.data)) {
        availableModels = json.data
          .map((item: { id?: string }) => item.id)
          .filter((id: unknown): id is string => typeof id === 'string');
      }
    } catch {
      // Some compatible endpoints may return empty or custom list
    }

    return {
      ok: true,
      latencyMs,
      status: res.status,
      modelsCount: availableModels.length,
      availableModels
    };
  } catch (err) {
    clearTimeout(timeout);
    const latencyMs = Date.now() - start;
    const msg = err instanceof Error ? err.message : String(err);
    const isAbort = msg.toLowerCase().includes('abort');
    return {
      ok: false,
      latencyMs,
      error: isAbort
        ? 'زمان انتظار برای اتصال به سرور به پایان رسید (Timeout). وضعیت شبکه یا آدرس سرور را بررسی کنید.'
        : `عدم امکان برقراری ارتباط با سرور: ${msg}`
    };
  }
});

// Streaming & non-streaming chat completions
ipcMain.handle(
  'api:chat-stream',
  async (
    event,
    payload: {
      streamId: string;
      baseUrl: string;
      apiKey: string;
      model: string;
      messages: unknown[];
      temperature: number;
      maxTokens: number;
      stream: boolean;
    }
  ) => {
    const { streamId, baseUrl, apiKey, model, messages, temperature, maxTokens, stream } = payload;
    const cleanUrl = normalizeBaseUrl(baseUrl);
    const controller = new AbortController();
    activeStreams.set(streamId, controller);

    const sendEvent = (data: Record<string, unknown>) => {
      if (!event.sender.isDestroyed()) {
        event.sender.send('api:chat-stream-event', { streamId, ...data });
      }
    };

    try {
      const res = await fetch(`${cleanUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey.trim()}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model,
          messages,
          temperature,
          max_tokens: maxTokens,
          stream,
          ...(stream ? { stream_options: { include_usage: true } } : {})
        }),
        signal: controller.signal
      });

      if (!res.ok) {
        const errText = await res.text();
        sendEvent({ type: 'error', error: mapHttpError(res.status, errText) });
        return { ok: false };
      }

      if (!stream) {
        const json = await res.json();
        const content = json?.choices?.[0]?.message?.content || '';
        const usage = json?.usage
          ? {
              promptTokens: json.usage.prompt_tokens,
              completionTokens: json.usage.completion_tokens,
              totalTokens: json.usage.total_tokens
            }
          : undefined;
        if (content) {
          sendEvent({ type: 'delta', content });
        }
        sendEvent({ type: 'done', usage });
        return { ok: true };
      }

      if (!res.body) {
        sendEvent({ type: 'error', error: 'پاسخ استریم از سرور دریافت نشد.' });
        return { ok: false };
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let usage: { promptTokens?: number; completionTokens?: number; totalTokens?: number } | undefined;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith(':')) continue;
          if (!trimmed.startsWith('data:')) continue;

          const dataStr = trimmed.slice(5).trim();
          if (dataStr === '[DONE]') {
            sendEvent({ type: 'done', usage });
            return { ok: true };
          }

          try {
            const parsed = JSON.parse(dataStr);
            if (parsed?.error) {
              sendEvent({
                type: 'error',
                error: parsed.error.message || 'خطا در جریان دریافت پاسخ از مدل'
              });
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
              sendEvent({ type: 'delta', content: textChunk });
            }
          } catch {
            // Ignore malformed SSE partial chunk
          }
        }
      }

      sendEvent({ type: 'done', usage });
      return { ok: true };
    } catch (err) {
      if (controller.signal.aborted) {
        sendEvent({ type: 'done' });
        return { ok: true, aborted: true };
      }
      const msg = err instanceof Error ? err.message : String(err);
      sendEvent({
        type: 'error',
        error: `خطای شبکه در دریافت پاسخ: ${msg}`
      });
      return { ok: false };
    } finally {
      activeStreams.delete(streamId);
    }
  }
);

ipcMain.handle('api:abort-stream', (_event, streamId: string) => {
  const controller = activeStreams.get(streamId);
  if (controller) {
    controller.abort();
    activeStreams.delete(streamId);
    return { ok: true };
  }
  return { ok: false };
});

function dataUrlToBlob(dataUrl: string, fallbackMime: string): { blob: Blob; mime: string } {
  const match = /^data:([^;]+);base64,([\s\S]+)$/.exec(dataUrl);
  const mime = match ? match[1] : fallbackMime;
  const base64 = match ? match[2] : dataUrl;
  const buffer = Buffer.from(base64, 'base64');
  return { blob: new Blob([buffer], { type: mime }), mime };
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

// Image generation & Image-to-Image editing (/v1/images/generations and /v1/images/edits)
ipcMain.handle(
  'api:generate-image',
  async (
    _event,
    payload: {
      baseUrl: string;
      apiKey: string;
      model: string;
      prompt: string;
      size: string;
      referenceImages?: Array<{ name: string; mimeType: string; data: string }>;
    }
  ) => {
    const cleanUrl = normalizeBaseUrl(payload.baseUrl);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120000);
    const refs = payload.referenceImages || [];

    try {
      let res: Response;

      if (refs.length > 0) {
        const form = new FormData();
        form.append('model', payload.model);
        form.append('prompt', payload.prompt || 'Edit and enhance this image');
        if (payload.size) form.append('size', payload.size);

        refs.forEach((ref, idx) => {
          const { blob } = dataUrlToBlob(ref.data, ref.mimeType || 'image/png');
          const fieldName = refs.length > 1 ? 'image[]' : 'image';
          form.append(fieldName, blob, ref.name || `reference-${idx + 1}.png`);
        });

        res = await fetch(`${cleanUrl}/images/edits`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${payload.apiKey.trim()}`
          },
          body: form,
          signal: controller.signal
        });

        // Fallback if gateway routes image-to-image through /images/generations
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
            }),
            signal: controller.signal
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
          }),
          signal: controller.signal
        });
      }

      clearTimeout(timeout);
      const text = await res.text();
      if (!res.ok) {
        return { ok: false, error: mapHttpError(res.status, text) };
      }

      const json = JSON.parse(text) as Record<string, unknown>;
      const url = extractMediaUrl(json);
      if (!url) {
        return { ok: false, error: 'تصویری از API بازگردانده نشد.' };
      }

      return { ok: true, url };
    } catch (err) {
      clearTimeout(timeout);
      const msg = err instanceof Error ? err.message : String(err);
      return { ok: false, error: `خطا در تولید تصویر: ${msg}` };
    }
  }
);

// Video generation (Text-to-Video, Image-to-Video, Video-to-Video) via OpenAI-compatible /v1/videos
ipcMain.handle(
  'api:generate-video',
  async (
    event,
    payload: {
      streamId: string;
      baseUrl: string;
      apiKey: string;
      model: string;
      prompt: string;
      size: string;
      seconds: string;
      referenceMedia?: { name: string; type: 'image' | 'video'; mimeType: string; data: string };
    }
  ) => {
    const cleanUrl = normalizeBaseUrl(payload.baseUrl);
    const controller = new AbortController();
    activeStreams.set(payload.streamId, controller);

    const sendProgress = (progressText: string) => {
      if (!event.sender.isDestroyed()) {
        event.sender.send('api:video-progress', { streamId: payload.streamId, progressText });
      }
    };

    try {
      sendProgress('در حال ارسال درخواست تولید ویدیو...');

      const buildRequest = (
        useMultipart: boolean
      ): { headers: Record<string, string>; body: BodyInit } => {
        if (useMultipart) {
          const form = new FormData();
          form.append('model', payload.model);
          form.append('prompt', payload.prompt || 'Generate a smooth realistic video');
          if (payload.size) form.append('size', payload.size);
          if (payload.seconds) form.append('seconds', payload.seconds);
          if (payload.referenceMedia) {
            const { blob } = dataUrlToBlob(
              payload.referenceMedia.data,
              payload.referenceMedia.mimeType ||
                (payload.referenceMedia.type === 'video' ? 'video/mp4' : 'image/png')
            );
            form.append(
              'input_reference',
              blob,
              payload.referenceMedia.name ||
                (payload.referenceMedia.type === 'video' ? 'reference.mp4' : 'reference.png')
            );
          }
          return {
            headers: { Authorization: `Bearer ${payload.apiKey.trim()}` },
            body: form as BodyInit
          };
        }

        return {
          headers: {
            Authorization: `Bearer ${payload.apiKey.trim()}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: payload.model,
            prompt: payload.prompt,
            size: payload.size || '1280x720',
            seconds: payload.seconds || '4'
          }) as BodyInit
        };
      };

      const useMultipart = Boolean(payload.referenceMedia);
      let reqInit = buildRequest(useMultipart);
      let endpointUsed = `${cleanUrl}/videos`;

      let res = await fetch(endpointUsed, {
        method: 'POST',
        headers: reqInit.headers,
        body: reqInit.body,
        signal: controller.signal
      });

      if (res.status === 404 || res.status === 405) {
        endpointUsed = `${cleanUrl}/videos/generations`;
        reqInit = buildRequest(useMultipart);
        res = await fetch(endpointUsed, {
          method: 'POST',
          headers: reqInit.headers,
          body: reqInit.body,
          signal: controller.signal
        });
      }

      const rawText = await res.text();
      if (!res.ok) {
        return { ok: false, error: mapHttpError(res.status, rawText) };
      }

      const json = JSON.parse(rawText) as Record<string, unknown>;
      const directUrl = extractMediaUrl(json);
      if (directUrl) {
        return { ok: true, url: directUrl };
      }

      const jobId = typeof json?.id === 'string' ? json.id : '';
      if (!jobId) {
        return { ok: false, error: 'پاسخ معتبری برای تولید ویدیو از سرور دریافت نشد.' };
      }

      // Async video job polling (up to ~4 minutes)
      for (let attempt = 0; attempt < 60; attempt++) {
        if (controller.signal.aborted) {
          return { ok: false, aborted: true, error: 'تولید ویدیو توسط کاربر متوقف شد.' };
        }

        await new Promise((r) => setTimeout(r, 4000));
        if (controller.signal.aborted) {
          return { ok: false, aborted: true, error: 'تولید ویدیو توسط کاربر متوقف شد.' };
        }

        const statusRes = await fetch(`${cleanUrl}/videos/${encodeURIComponent(jobId)}`, {
          method: 'GET',
          headers: { Authorization: `Bearer ${payload.apiKey.trim()}` },
          signal: controller.signal
        });

        if (!statusRes.ok) {
          const errTxt = await statusRes.text();
          return { ok: false, error: mapHttpError(statusRes.status, errTxt) };
        }

        const jobJson = (await statusRes.json()) as Record<string, unknown>;
        const status = String(jobJson?.status || '').toLowerCase();
        const progress = typeof jobJson?.progress === 'number' ? jobJson.progress : null;

        if (progress !== null) {
          sendProgress(`در حال پردازش و تولید ویدیو (${Math.round(progress)}٪)...`);
        } else {
          sendProgress(`در حال پردازش و تولید ویدیو (${status || 'در صف'})...`);
        }

        if (status === 'completed' || status === 'succeeded' || status === 'success' || status === 'done') {
          const readyUrl = extractMediaUrl(jobJson);
          if (readyUrl) {
            return { ok: true, url: readyUrl };
          }

          // Fallback to /v1/videos/{id}/content binary download
          const contentRes = await fetch(
            `${cleanUrl}/videos/${encodeURIComponent(jobId)}/content`,
            {
              method: 'GET',
              headers: { Authorization: `Bearer ${payload.apiKey.trim()}` },
              signal: controller.signal
            }
          );

          if (!contentRes.ok) {
            return { ok: false, error: 'ویدیو تکمیل شد اما دریافت فایل خروجی ناموفق بود.' };
          }

          const arrBuf = await contentRes.arrayBuffer();
          const mime = contentRes.headers.get('content-type') || 'video/mp4';
          const dataUri = `data:${mime};base64,${Buffer.from(arrBuf).toString('base64')}`;
          return { ok: true, url: dataUri };
        }

        if (status === 'failed' || status === 'error' || status === 'canceled' || status === 'cancelled') {
          const errObj = jobJson?.error as Record<string, unknown> | undefined;
          const errDetail =
            (errObj && typeof errObj.message === 'string' && errObj.message) ||
            'تولید ویدیو با خطا متوقف شد.';
          return { ok: false, error: errDetail };
        }
      }

      return { ok: false, error: 'زمان انتظار برای ساخت ویدیو به پایان رسید (Timeout).' };
    } catch (err) {
      if (controller.signal.aborted) {
        return { ok: false, aborted: true, error: 'تولید ویدیو متوقف شد.' };
      }
      const msg = err instanceof Error ? err.message : String(err);
      return { ok: false, error: `خطا در تولید ویدیو: ${msg}` };
    } finally {
      activeStreams.delete(payload.streamId);
    }
  }
);

async function saveMediaUrlToDialog(
  url: string,
  title: string,
  defaultPath: string,
  filters: Electron.FileFilter[],
  downloadLabel: string
) {
  if (!mainWindow) return { ok: false };

  const result = await dialog.showSaveDialog(mainWindow, {
    title,
    defaultPath,
    filters
  });

  if (result.canceled || !result.filePath) {
    return { ok: false, canceled: true };
  }

  try {
    if (url.startsWith('data:')) {
      const base64 = url.split(',')[1] || '';
      await fs.writeFile(result.filePath, Buffer.from(base64, 'base64'));
      return { ok: true, filePath: result.filePath };
    }

    const res = await fetch(url);
    if (!res.ok) {
      return { ok: false, error: `${downloadLabel} (${res.status})` };
    }
    const arrayBuffer = await res.arrayBuffer();
    await fs.writeFile(result.filePath, Buffer.from(arrayBuffer));
    return { ok: true, filePath: result.filePath };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `ذخیره فایل ناموفق بود: ${msg}` };
  }
}

// Speech-to-Text via /v1/audio/transcriptions (Whisper / STT)
ipcMain.handle(
  'api:transcribe-audio',
  async (
    _event,
    payload: {
      baseUrl: string;
      apiKey: string;
      model: string;
      audio: { name: string; mimeType: string; data: string };
      language?: string;
      prompt?: string;
    }
  ) => {
    const cleanUrl = normalizeBaseUrl(payload.baseUrl);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120000);

    try {
      const { blob } = dataUrlToBlob(payload.audio.data, payload.audio.mimeType || 'audio/webm');
      const form = new FormData();
      form.append('file', blob, payload.audio.name || 'audio.webm');
      form.append('model', payload.model || 'whisper-1');
      if (payload.language && payload.language !== 'auto') {
        form.append('language', payload.language);
      }
      if (payload.prompt?.trim()) {
        form.append('prompt', payload.prompt.trim());
      }

      const res = await fetch(`${cleanUrl}/audio/transcriptions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${payload.apiKey.trim()}`
        },
        body: form,
        signal: controller.signal
      });
      clearTimeout(timeout);

      const textBody = await res.text();
      if (!res.ok) {
        return { ok: false, error: mapHttpError(res.status, textBody) };
      }

      try {
        const json = JSON.parse(textBody) as { text?: string };
        return { ok: true, text: json.text ?? textBody };
      } catch {
        return { ok: true, text: textBody };
      }
    } catch (err) {
      clearTimeout(timeout);
      const msg = err instanceof Error ? err.message : String(err);
      return { ok: false, error: `خطا در تبدیل صوت به متن: ${msg}` };
    }
  }
);

// Text-to-Speech via /v1/audio/speech (TTS)
ipcMain.handle(
  'api:text-to-speech',
  async (
    _event,
    payload: {
      baseUrl: string;
      apiKey: string;
      model: string;
      input: string;
      voice: string;
      format: string;
    }
  ) => {
    const cleanUrl = normalizeBaseUrl(payload.baseUrl);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120000);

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
        }),
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (!res.ok) {
        const errText = await res.text();
        return { ok: false, error: mapHttpError(res.status, errText) };
      }

      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const json = (await res.json()) as Record<string, unknown>;
        const url = extractMediaUrl(json);
        if (url) return { ok: true, url };
        return { ok: false, error: 'فایل صوتی از API بازگردانده نشد.' };
      }

      const arrBuf = await res.arrayBuffer();
      const mime = contentType.startsWith('audio/')
        ? contentType.split(';')[0]
        : payload.format === 'wav'
        ? 'audio/wav'
        : payload.format === 'opus'
        ? 'audio/ogg'
        : 'audio/mpeg';
      const dataUri = `data:${mime};base64,${Buffer.from(arrBuf).toString('base64')}`;
      return { ok: true, url: dataUri };
    } catch (err) {
      clearTimeout(timeout);
      const msg = err instanceof Error ? err.message : String(err);
      return { ok: false, error: `خطا در تبدیل متن به صوت: ${msg}` };
    }
  }
);

// Text Embeddings via /v1/embeddings
ipcMain.handle(
  'api:create-embedding',
  async (
    _event,
    payload: {
      baseUrl: string;
      apiKey: string;
      model: string;
      input: string;
    }
  ) => {
    const cleanUrl = normalizeBaseUrl(payload.baseUrl);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);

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
        }),
        signal: controller.signal
      });
      clearTimeout(timeout);

      const textBody = await res.text();
      if (!res.ok) {
        return { ok: false, error: mapHttpError(res.status, textBody) };
      }

      const json = JSON.parse(textBody) as {
        data?: Array<{ embedding?: number[] }>;
        usage?: { total_tokens?: number };
      };
      const vector = json?.data?.[0]?.embedding;
      if (!Array.isArray(vector) || vector.length === 0) {
        return { ok: false, error: 'بردار معتبری از API دریافت نشد.' };
      }

      return {
        ok: true,
        dimensions: vector.length,
        vector,
        totalTokens: json?.usage?.total_tokens
      };
    } catch (err) {
      clearTimeout(timeout);
      const msg = err instanceof Error ? err.message : String(err);
      return { ok: false, error: `خطا در ساخت Embedding: ${msg}` };
    }
  }
);

// Download & save image, video, or audio to user's disk
ipcMain.handle('api:save-image', async (_event, { url, defaultName }: { url: string; defaultName?: string }) =>
  saveMediaUrlToDialog(
    url,
    'ذخیره تصویر تولیدشده',
    defaultName || `meligpt-image-${Date.now()}.png`,
    [{ name: 'Images', extensions: ['png', 'jpg', 'webp'] }],
    'خطا در دانلود تصویر'
  )
);

ipcMain.handle('api:save-video', async (_event, { url, defaultName }: { url: string; defaultName?: string }) =>
  saveMediaUrlToDialog(
    url,
    'ذخیره ویدیو تولیدشده',
    defaultName || `meligpt-video-${Date.now()}.mp4`,
    [{ name: 'Videos', extensions: ['mp4', 'webm', 'mov'] }],
    'خطا در دانلود ویدیو'
  )
);

ipcMain.handle('api:save-audio', async (_event, { url, defaultName }: { url: string; defaultName?: string }) =>
  saveMediaUrlToDialog(
    url,
    'ذخیره فایل صوتی',
    defaultName || `meligpt-audio-${Date.now()}.mp3`,
    [{ name: 'Audio', extensions: ['mp3', 'wav', 'ogg', 'webm'] }],
    'خطا در دانلود فایل صوتی'
  )
);

// Export chat file dialog
ipcMain.handle(
  'file:export',
  async (_event, { content, defaultName, filters }: { content: string; defaultName: string; filters: Electron.FileFilter[] }) => {
    if (!mainWindow) return { ok: false };
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'خروجی گرفتن از گفتگو',
      defaultPath: defaultName,
      filters
    });

    if (result.canceled || !result.filePath) return { ok: false, canceled: true };
    await fs.writeFile(result.filePath, content, 'utf-8');
    return { ok: true, filePath: result.filePath };
  }
);

ipcMain.handle('shell:open-external', async (_event, url: string) => {
  if (url.startsWith('https://') || url.startsWith('http://')) {
    await shell.openExternal(url);
  }
});

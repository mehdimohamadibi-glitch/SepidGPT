import {
  hasNativeVault,
  separateCredentials,
  storeCredentials,
  restoreCredentials
} from './credentials';
import { Capacitor } from '@capacitor/core';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { openUrl } from '@tauri-apps/plugin-opener';
import { AppSettings, ChatSession, Language, SkillItem } from '../types';
import { DEFAULT_APP_SETTINGS, DEFAULT_SKILLS } from '../constants/models';
import { queueChatSave, readChatDatabase, writeChatDatabase } from './storage';
import { openAIProvider } from './providers/openai';
import { parseBackup } from './backup';
import { packHistory, unpackHistory } from './assets';

const SETTINGS_STORAGE_KEY = 'sepidgpt_settings_v1';
const LEGACY_SETTINGS_KEY = 'meligpt_settings_v1';
const CHATS_STORAGE_KEY = 'sepidgpt_chats_v1';
const LEGACY_CHATS_KEY = 'meligpt_chats_v1';
const FALLBACK_KEY = 'sepidgpt_chats_fallback_v1';
const nativeAssets = new Set<string>();
const validateHistory = (chats: unknown) =>
  parseBackup(JSON.stringify({ app: 'SepidGPT', version: 1, chats }), Infinity);

export const GITHUB_REPO_URL = 'https://github.com/mehdimohamadibi-glitch/SepidGPT';

export const isDesktopApp = (): boolean => typeof window !== 'undefined' && isTauri();

/** Returns true on native mobile (Capacitor) or mobile/narrow touch viewports so Enter inserts a newline. */
export const isMobileDevice = (): boolean => {
  if (isDesktopApp()) return false;
  if (Capacitor.isNativePlatform()) return true;
  if (typeof window === 'undefined') return false;
  const coarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const mobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent || ''
  );
  return mobileUa || coarsePointer || window.innerWidth < 768;
};

function mergeBuiltInSkills(savedSkills?: SkillItem[]): SkillItem[] {
  if (!Array.isArray(savedSkills) || savedSkills.length === 0) {
    return DEFAULT_SKILLS;
  }
  const existingIds = new Set(savedSkills.map((s) => s.id));
  const missingBuiltIns = DEFAULT_SKILLS.filter((s) => !existingIds.has(s.id));
  return [...savedSkills, ...missingBuiltIns];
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

function triggerWebDownload(urlOrBlob: string, filename: string) {
  const a = document.createElement('a');
  a.href = urlOrBlob;
  a.download = filename;
  a.target = '_blank';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

async function resolveBytesFromMediaUrl(url: string): Promise<Uint8Array> {
  if (url.startsWith('data:')) {
    return dataUrlToUint8Array(url);
  }
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return new Uint8Array(await res.arrayBuffer());
}

async function saveMediaAsset(
  url: string,
  defaultName: string
): Promise<{ ok: boolean; filePath?: string; error?: string; canceled?: boolean }> {
  if (isDesktopApp()) {
    try {
      const bytes = await resolveBytesFromMediaUrl(url);
      const savedPath = await invoke<string | null>('save_user_bytes', {
        defaultName,
        bytes: Array.from(bytes)
      });
      if (!savedPath) return { ok: false, canceled: true };
      return { ok: true, filePath: savedPath };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  }
  triggerWebDownload(url, defaultName);
  return { ok: true };
}

export const desktopBridge = {
  async setTheme(theme: 'dark' | 'light') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    if (isDesktopApp()) {
      await getCurrentWindow()
        .setTheme(theme)
        .catch(() => {});
    }
  },

  async setFullscreen(fullscreen?: boolean, targetEl?: HTMLElement | null): Promise<boolean> {
    if (isDesktopApp()) {
      try {
        const win = getCurrentWindow();
        const current = await win.isFullscreen().catch(() => false);
        const want = typeof fullscreen === 'boolean' ? fullscreen : !current;
        await win.setFullscreen(want);
        return await win.isFullscreen().catch(() => want);
      } catch {
        return false;
      }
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
    if (isDesktopApp()) {
      return await getCurrentWindow()
        .isFullscreen()
        .catch(() => false);
    }
    return Boolean(document.fullscreenElement);
  },

  setLanguage(lang: Language) {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  },

  async readPublicSettings(): Promise<AppSettings> {
    if (isDesktopApp()) {
      try {
        const raw = await invoke<string | null>('read_store_file', { filename: 'settings.json' });
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<AppSettings>;
          return {
            ...DEFAULT_APP_SETTINGS,
            ...parsed,
            skills: mergeBuiltInSkills(parsed?.skills),
            cachedModels: parsed?.cachedModels || [],
            favoriteModels: parsed?.favoriteModels?.length
              ? parsed.favoriteModels
              : DEFAULT_APP_SETTINGS.favoriteModels
          };
        }
      } catch (error) {
        // Do not turn a corrupt native settings file into defaults and overwrite its vault.
        throw error;
      }
    }
    try {
      const raw =
        localStorage.getItem(SETTINGS_STORAGE_KEY) || localStorage.getItem(LEGACY_SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppSettings>;
        return {
          ...DEFAULT_APP_SETTINGS,
          ...parsed,
          skills: mergeBuiltInSkills(parsed?.skills),
          cachedModels: parsed?.cachedModels || [],
          favoriteModels: parsed?.favoriteModels?.length
            ? parsed.favoriteModels
            : DEFAULT_APP_SETTINGS.favoriteModels
        };
      }
    } catch {
      // Ignore storage error
    }
    return DEFAULT_APP_SETTINGS;
  },

  async getSettings(): Promise<AppSettings> {
    const settings = await desktopBridge.readPublicSettings();
    if (!hasNativeVault()) return settings;
    const restored = await restoreCredentials(settings);
    await desktopBridge.saveSettings(restored);
    return restored;
  },

  async saveSettings(settings: AppSettings): Promise<void> {
    let persisted = settings;
    if (hasNativeVault()) {
      const { publicSettings, secret } = separateCredentials(settings);
      await storeCredentials(secret);
      persisted = publicSettings;
    }
    const json = JSON.stringify(persisted);
    if (isDesktopApp())
      await invoke('write_store_file', { filename: 'settings.json', contents: json });
    localStorage.setItem(SETTINGS_STORAGE_KEY, json);
    if (hasNativeVault()) localStorage.removeItem(LEGACY_SETTINGS_KEY);
  },

  async loadChats(): Promise<ChatSession[]> {
    if (isDesktopApp()) {
      const raw = await invoke<string | null>('read_store_file', { filename: 'chats.json' });
      if (raw)
        return validateHistory(
          await unpackHistory(JSON.parse(raw), (id) => invoke<string>('read_asset', { id }))
        );
    }
    if (localStorage.getItem(FALLBACK_KEY)) {
      const raw = localStorage.getItem(CHATS_STORAGE_KEY);
      if (raw) return validateHistory(JSON.parse(raw));
    }
    let saved: ChatSession[] | undefined;
    try {
      saved = await readChatDatabase();
    } catch {
      // Older WebViews/private browsing can lack IndexedDB. Read the legacy store.
    }
    if (saved) return validateHistory(saved);
    const raw = localStorage.getItem(CHATS_STORAGE_KEY) || localStorage.getItem(LEGACY_CHATS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error('Invalid chat history');
    // Migration is non-destructive: retain legacy history until an IndexedDB save succeeds.
    try {
      await writeChatDatabase(parsed);
    } catch {
      /* Local storage remains available. */
    }
    return validateHistory(parsed);
  },

  saveChats(chats: ChatSession[]): Promise<void> {
    const snapshot = structuredClone(chats);
    return queueChatSave(async () => {
      if (isDesktopApp()) {
        const { history, writes } = packHistory(snapshot);
        for (const [id, data] of writes) {
          if (!nativeAssets.has(id)) {
            await invoke('write_asset', { id, data });
            nativeAssets.add(id);
          }
        }
        await invoke('write_store_file', {
          filename: 'chats.json',
          contents: JSON.stringify(history)
        });
        await invoke('prune_assets', { keep: [...writes.keys()] }).catch(() => {});
        for (const id of nativeAssets) if (!writes.has(id)) nativeAssets.delete(id);
        return;
      }
      try {
        await writeChatDatabase(snapshot);
        localStorage.removeItem(FALLBACK_KEY);
        localStorage.removeItem(CHATS_STORAGE_KEY);
      } catch {
        // This throws on quota failure so the UI can report that history was not saved.
        localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(snapshot));
        localStorage.setItem(FALLBACK_KEY, '1');
      }
    });
  },

  ...openAIProvider,

  async saveImage(url: string, defaultName?: string) {
    return saveMediaAsset(url, defaultName || 'sepidgpt-image.png');
  },

  async saveVideo(url: string, defaultName?: string) {
    return saveMediaAsset(url, defaultName || 'sepidgpt-video.mp4');
  },

  async saveAudio(url: string, defaultName?: string) {
    return saveMediaAsset(url, defaultName || 'sepidgpt-audio.mp3');
  },

  async exportFile(
    content: string,
    defaultName: string,
    _filters: Array<{ name: string; extensions: string[] }>
  ) {
    if (isDesktopApp()) {
      try {
        const bytes = new TextEncoder().encode(content);
        const savedPath = await invoke<string | null>('save_user_bytes', {
          defaultName,
          bytes: Array.from(bytes)
        });
        if (!savedPath) return { ok: false, canceled: true };
        return { ok: true, filePath: savedPath };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : String(err) };
      }
    }
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    triggerWebDownload(url, defaultName);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true };
  },

  async openExternal(url: string) {
    if (!/^https?:\/\//i.test(url) && !/^mailto:/i.test(url)) return;
    if (isDesktopApp()) {
      await openUrl(url).catch(() => {
        window.open(url, '_blank', 'noopener,noreferrer');
      });
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  }
};

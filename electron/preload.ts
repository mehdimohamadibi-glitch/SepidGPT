import { contextBridge, ipcRenderer } from 'electron';

export interface ElectronBridge {
  setTheme: (theme: 'dark' | 'light') => Promise<void>;
  setFullscreen: (fullscreen?: boolean) => Promise<boolean>;
  isFullscreen: () => Promise<boolean>;
  getSettings: () => Promise<unknown>;
  saveSettings: (settings: unknown) => Promise<{ ok: boolean }>;
  loadChats: () => Promise<unknown[]>;
  saveChats: (chats: unknown[]) => Promise<{ ok: boolean }>;
  testConnection: (args: { baseUrl: string; apiKey: string }) => Promise<unknown>;
  startChatStream: (payload: unknown) => Promise<{ ok: boolean; aborted?: boolean }>;
  abortChatStream: (streamId: string) => Promise<{ ok: boolean }>;
  onChatStreamEvent: (callback: (data: unknown) => void) => () => void;
  generateImage: (payload: unknown) => Promise<{ ok: boolean; url?: string; error?: string }>;
  generateVideo: (payload: unknown) => Promise<{ ok: boolean; url?: string; error?: string; aborted?: boolean }>;
  onVideoProgress: (callback: (data: { streamId: string; progressText: string }) => void) => () => void;
  transcribeAudio: (payload: unknown) => Promise<{ ok: boolean; text?: string; error?: string }>;
  textToSpeech: (payload: unknown) => Promise<{ ok: boolean; url?: string; error?: string }>;
  createEmbedding: (payload: unknown) => Promise<{ ok: boolean; dimensions?: number; vector?: number[]; totalTokens?: number; error?: string }>;
  saveImage: (payload: { url: string; defaultName?: string }) => Promise<{ ok: boolean; filePath?: string; error?: string; canceled?: boolean }>;
  saveVideo: (payload: { url: string; defaultName?: string }) => Promise<{ ok: boolean; filePath?: string; error?: string; canceled?: boolean }>;
  saveAudio: (payload: { url: string; defaultName?: string }) => Promise<{ ok: boolean; filePath?: string; error?: string; canceled?: boolean }>;
  exportFile: (payload: { content: string; defaultName: string; filters: Array<{ name: string; extensions: string[] }> }) => Promise<{ ok: boolean; filePath?: string; canceled?: boolean }>;
  openExternal: (url: string) => Promise<void>;
}

const api: ElectronBridge = {
  setTheme: (theme) => ipcRenderer.invoke('window:set-theme', theme),
  setFullscreen: (fullscreen) => ipcRenderer.invoke('window:set-fullscreen', fullscreen),
  isFullscreen: () => ipcRenderer.invoke('window:is-fullscreen'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
  loadChats: () => ipcRenderer.invoke('chats:load'),
  saveChats: (chats) => ipcRenderer.invoke('chats:save', chats),
  testConnection: (args) => ipcRenderer.invoke('api:test-connection', args),
  startChatStream: (payload) => ipcRenderer.invoke('api:chat-stream', payload),
  abortChatStream: (streamId) => ipcRenderer.invoke('api:abort-stream', streamId),
  onChatStreamEvent: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, data: unknown) => callback(data);
    ipcRenderer.on('api:chat-stream-event', listener);
    return () => ipcRenderer.removeListener('api:chat-stream-event', listener);
  },
  generateImage: (payload) => ipcRenderer.invoke('api:generate-image', payload),
  generateVideo: (payload) => ipcRenderer.invoke('api:generate-video', payload),
  onVideoProgress: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, data: { streamId: string; progressText: string }) =>
      callback(data);
    ipcRenderer.on('api:video-progress', listener);
    return () => ipcRenderer.removeListener('api:video-progress', listener);
  },
  saveImage: (payload) => ipcRenderer.invoke('api:save-image', payload),
  saveVideo: (payload) => ipcRenderer.invoke('api:save-video', payload),
  saveAudio: (payload) => ipcRenderer.invoke('api:save-audio', payload),
  transcribeAudio: (payload) => ipcRenderer.invoke('api:transcribe-audio', payload),
  textToSpeech: (payload) => ipcRenderer.invoke('api:text-to-speech', payload),
  createEmbedding: (payload) => ipcRenderer.invoke('api:create-embedding', payload),
  exportFile: (payload) => ipcRenderer.invoke('file:export', payload),
  openExternal: (url) => ipcRenderer.invoke('shell:open-external', url)
};

contextBridge.exposeInMainWorld('meliApi', api);

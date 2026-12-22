import { Capacitor, registerPlugin } from '@capacitor/core';
import { invoke, isTauri } from '@tauri-apps/api/core';
import type { AppSettings } from '../types';

interface Vault {
  get(): Promise<{ value: string | null }>;
  set(options: { value: string }): Promise<void>;
}
const androidVault = registerPlugin<Vault>('SecureCredentials');
export const hasNativeVault = () => isTauri() || Capacitor.getPlatform() === 'android';
export function separateCredentials(settings: AppSettings) {
  return {
    publicSettings: {
      ...settings,
      apiKey: '',
      profiles: settings.profiles.map((p) => ({ ...p, key: '' }))
    },
    secret: JSON.stringify({
      apiKey: settings.apiKey,
      profiles: Object.fromEntries(settings.profiles.map((p) => [p.id, p.key]))
    })
  };
}
export async function storeCredentials(secret: string): Promise<void> {
  if (isTauri()) await invoke('write_credentials', { value: secret });
  else await androidVault.set({ value: secret });
}
export async function restoreCredentials(settings: AppSettings): Promise<AppSettings> {
  const raw = isTauri()
    ? await invoke<string | null>('read_credentials')
    : (await androidVault.get()).value;
  if (!raw) return settings; // Legacy plaintext is migrated after successful vault write.
  const secret = JSON.parse(raw) as { apiKey: string; profiles: Record<string, string> };
  return {
    ...settings,
    apiKey: secret.apiKey || '',
    profiles: settings.profiles.map((p) => ({ ...p, key: secret.profiles?.[p.id] || '' }))
  };
}

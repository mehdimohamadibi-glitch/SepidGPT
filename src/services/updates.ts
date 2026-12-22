import { Capacitor, CapacitorHttp, registerPlugin } from '@capacitor/core';
import { isTauri } from '@tauri-apps/api/core';
import { version as currentVersion } from '../../package.json';

export { currentVersion };
export const RELEASES_URL = 'https://github.com/mehdimohamadibi-glitch/SepidGPT/releases/latest';
const API_URL = 'https://api.github.com/repos/mehdimohamadibi-glitch/SepidGPT/releases/latest';
export interface AppUpdate {
  version: string;
  notes: string;
  dispose?: () => Promise<void>;
  install: (progress: (percent: number) => void) => Promise<void>;
}
interface AndroidUpdater {
  install(options: { url: string }): Promise<void>;
}
const android = registerPlugin<AndroidUpdater>('AppUpdater');
export function isNewerVersion(candidate: string, current: string): boolean {
  const parse = (value: string) => /^v?(\d+)\.(\d+)\.(\d+)$/.exec(value)?.slice(1).map(Number);
  const next = parse(candidate);
  const previous = parse(current);
  if (!next || !previous) return false;
  for (let i = 0; i < 3; i++) {
    if (next[i] !== previous[i]) return next[i] > previous[i];
  }
  return false;
}
export async function checkForUpdate(): Promise<AppUpdate | null> {
  if (isTauri()) {
    const { check } = await import('@tauri-apps/plugin-updater');
    const update = await check({ timeout: 20000 });
    if (!update) return null;
    return {
      version: update.version,
      notes: update.body || '',
      dispose: () => update.close(),
      install: async (progress) => {
        let received = 0;
        let total = 0;
        await update.downloadAndInstall((event) => {
          if (event.event === 'Started') total = event.data.contentLength || 0;
          if (event.event === 'Progress') {
            received += event.data.chunkLength;
            if (total) progress(Math.min(99, Math.round((received / total) * 100)));
          }
          if (event.event === 'Finished') progress(100);
        });
        const { relaunch } = await import('@tauri-apps/plugin-process');
        await relaunch();
      }
    };
  }
  const nativeAndroid = Capacitor.getPlatform() === 'android';
  let release;
  if (nativeAndroid) {
    const response = await CapacitorHttp.get({
      url: API_URL,
      connectTimeout: 20000,
      readTimeout: 20000,
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (response.status < 200 || response.status >= 300)
      throw new Error('Update server unavailable');
    release = response.data;
  } else {
    const response = await fetch(API_URL, {
      signal: AbortSignal.timeout(20000),
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (!response.ok) throw new Error('Update server unavailable');
    release = await response.json();
  }
  if (release.draft || release.prerelease || !isNewerVersion(release.tag_name, currentVersion))
    return null;
  const apk = release.assets?.find(
    (asset: { name: string }) => asset.name === 'SepidGPT-Android.apk'
  );
  if (nativeAndroid && !apk) throw new Error('Release APK unavailable');
  return {
    version: String(release.tag_name).replace(/^v/, ''),
    notes: String(release.body || ''),
    install: async () => {
      if (nativeAndroid) await android.install({ url: apk.browser_download_url });
      else window.open(RELEASES_URL, '_blank', 'noopener,noreferrer');
    }
  };
}

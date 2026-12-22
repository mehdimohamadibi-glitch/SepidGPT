import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const platform = vi.hoisted(() => ({
  desktop: false,
  android: false,
  check: vi.fn(),
  install: vi.fn(),
  get: vi.fn(),
  relaunch: vi.fn()
}));
vi.mock('@tauri-apps/api/core', () => ({ isTauri: () => platform.desktop }));
vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => (platform.android ? 'android' : 'web') },
  CapacitorHttp: { get: platform.get },
  registerPlugin: () => ({ install: platform.install })
}));
vi.mock('@tauri-apps/plugin-updater', () => ({ check: platform.check }));
vi.mock('@tauri-apps/plugin-process', () => ({ relaunch: platform.relaunch }));
import { checkForUpdate, currentVersion, isNewerVersion } from '../src/services/updates';
beforeEach(() => {
  platform.desktop = false;
  platform.android = false;
  vi.resetAllMocks();
});
afterEach(() => vi.unstubAllGlobals());
describe('release versions', () => {
  it('compares numeric stable versions and refuses malformed or prerelease versions', () => {
    expect(isNewerVersion('v2.10.0', '2.9.9')).toBe(true);
    expect(isNewerVersion('2.2.0', '2.2.0')).toBe(false);
    expect(isNewerVersion('2.1.9', '2.2.0')).toBe(false);
    expect(isNewerVersion('3.0.0-rc.1', '2.2.0')).toBe(false);
    expect(isNewerVersion('unknown', currentVersion)).toBe(false);
  });
  it('keeps missing servers and equal versions distinct', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ tag_name: 'v' + currentVersion, assets: [] }))
        )
    );
    expect(await checkForUpdate()).toBe(null);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 503 })));
    await expect(checkForUpdate()).rejects.toThrow('unavailable');
  });
  it('does not offer draft or prerelease updates', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify({ tag_name: 'v99.0.0', prerelease: true })))
    );
    expect(await checkForUpdate()).toBe(null);
  });
});
describe('native update flows', () => {
  it('uses the signed Tauri updater and restarts only after installation succeeds', async () => {
    platform.desktop = true;
    const close = vi.fn().mockResolvedValue(undefined);
    const install = vi.fn(async (event) => {
      event({ event: 'Started', data: { contentLength: 10 } });
      event({ event: 'Progress', data: { chunkLength: 5 } });
      event({ event: 'Finished' });
    });
    platform.check.mockResolvedValue({
      version: '99.0.0',
      body: 'notes',
      downloadAndInstall: install,
      close
    });
    const update = await checkForUpdate();
    const progress = vi.fn();
    await update!.install(progress);
    expect(progress.mock.calls.map(([value]) => value)).toEqual([50, 100]);
    expect(platform.relaunch).toHaveBeenCalledOnce();
    install.mockRejectedValueOnce(new Error('signature mismatch'));
    platform.relaunch.mockClear();
    await expect(update!.install(progress)).rejects.toThrow('signature mismatch');
    expect(platform.relaunch).not.toHaveBeenCalled();
    await update!.dispose!();
    expect(close).toHaveBeenCalledOnce();
  });
  it('passes the release APK to the Android installer without touching API credentials', async () => {
    platform.android = true;
    const url =
      'https://github.com/mehdimohamadibi-glitch/SepidGPT/releases/download/v99.0.0/SepidGPT-Android.apk';
    platform.get.mockResolvedValue({
      status: 200,
      data: {
        tag_name: 'v99.0.0',
        assets: [{ name: 'SepidGPT-Android.apk', browser_download_url: url }]
      }
    });
    const update = await checkForUpdate();
    await update!.install(vi.fn());
    expect(platform.install).toHaveBeenCalledWith({ url });
    expect(JSON.stringify(platform.get.mock.calls)).not.toContain('Authorization');
  });
  it('rejects releases without an Android APK', async () => {
    platform.android = true;
    platform.get.mockResolvedValue({ status: 200, data: { tag_name: 'v99.0.0', assets: [] } });
    await expect(checkForUpdate()).rejects.toThrow('APK unavailable');
  });
});

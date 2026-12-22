import { beforeEach, expect, it, vi } from 'vitest';
const native = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('@tauri-apps/api/core', () => ({ invoke: native.invoke, isTauri: () => true }));
import { desktopBridge } from '../src/services/bridge';
import { DEFAULT_APP_SETTINGS } from '../src/constants/models';
import { createDemoChat } from '../src/constants/demo';
const settings = {
  ...DEFAULT_APP_SETTINGS,
  apiKey: 'legacy-test-secret',
  profiles: [{ id: 'p', name: 'Test', baseUrl: 'https://example.test', key: 'profile-test-secret' }]
};
beforeEach(() => {
  localStorage.clear();
  native.invoke.mockReset();
});
it('migrates secrets to the vault before writing redacted settings', async () => {
  const calls: string[] = [];
  native.invoke.mockImplementation(async (command, args) => {
    calls.push(command);
    if (command === 'read_store_file') return JSON.stringify(settings);
    if (command === 'read_credentials') return null;
    if (command === 'write_credentials') expect(args.value).toContain('legacy-test-secret');
    if (command === 'write_store_file') expect(args.contents).not.toContain('test-secret');
  });
  expect((await desktopBridge.getSettings()).apiKey).toBe('legacy-test-secret');
  expect(calls.indexOf('write_credentials')).toBeLessThan(calls.indexOf('write_store_file'));
  expect(localStorage.getItem('sepidgpt_settings_v1')).not.toContain('test-secret');
});
it('does not replace legacy settings if the secure write fails', async () => {
  localStorage.setItem('sepidgpt_settings_v1', JSON.stringify(settings));
  native.invoke.mockImplementation(async (command) => {
    if (command === 'read_store_file') return JSON.stringify(settings);
    if (command === 'read_credentials') return null;
    if (command === 'write_credentials') throw new Error('Locked');
  });
  await expect(desktopBridge.getSettings()).rejects.toThrow('Locked');
  expect(localStorage.getItem('sepidgpt_settings_v1')).toContain('legacy-test-secret');
  expect(native.invoke.mock.calls.some(([name]) => name === 'write_store_file')).toBe(false);
});
it('preserves the vault when native settings are corrupt', async () => {
  native.invoke.mockImplementation(async (command) =>
    command === 'read_store_file' ? '{broken' : null
  );
  await expect(desktopBridge.getSettings()).rejects.toThrow();
  expect(native.invoke.mock.calls.map(([name]) => name)).toEqual(['read_store_file']);
});
it('does not resend unchanged native assets and prunes only after a successful history save', async () => {
  const chat = createDemoChat('en');
  chat.id = 'native-asset-test';
  chat.messages[0].attachments = [
    {
      id: 'file',
      name: 'image.png',
      type: 'image',
      size: 3,
      mimeType: 'image/png',
      data: 'data:image/png;base64,YWJj'
    }
  ];
  native.invoke.mockResolvedValue(undefined);
  await desktopBridge.saveChats([chat]);
  await desktopBridge.saveChats([chat]);
  expect(native.invoke.mock.calls.filter(([name]) => name === 'write_asset')).toHaveLength(1);
  const calls = native.invoke.mock.calls.map(([name]) => name);
  expect(calls).toEqual([
    'write_asset',
    'write_store_file',
    'prune_assets',
    'write_store_file',
    'prune_assets'
  ]);
  native.invoke.mockReset();
  native.invoke.mockImplementation(async (command) => {
    if (command === 'write_store_file') throw new Error('disk');
  });
  await expect(desktopBridge.saveChats([])).rejects.toThrow('disk');
  expect(native.invoke.mock.calls.some(([name]) => name === 'prune_assets')).toBe(false);
});

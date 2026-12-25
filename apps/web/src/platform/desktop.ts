/**
 * Tauri bridge. Imported only when VITE_APP_TARGET=desktop (see ./index.ts).
 * Each call maps to a single permission granted in src-tauri/capabilities/main.json.
 */
import { invoke } from '@tauri-apps/api/core';
import { getVersion } from '@tauri-apps/api/app';
import { openUrl } from '@tauri-apps/plugin-opener';
import { DESKTOP_SECURE_KEY_PATTERN, isSafeToOpenExternally } from '@certaloom/shared';

function assertAllowedKey(key: string) {
  // lib.rs enforces the same rule; checking here gives a clear error in development.
  if (!DESKTOP_SECURE_KEY_PATTERN.test(key)) {
    throw new Error(`Refusing to use secure storage for key "${key}".`);
  }
}

export async function secureGet(key: string): Promise<string | null> {
  assertAllowedKey(key);
  return (await invoke<string | null>('secure_store_get', { key })) ?? null;
}

export async function secureSet(key: string, value: string): Promise<void> {
  assertAllowedKey(key);
  await invoke('secure_store_set', { key, value });
}

export async function secureRemove(key: string): Promise<void> {
  assertAllowedKey(key);
  await invoke('secure_store_delete', { key });
}

export async function openUrlInSystemBrowser(url: string): Promise<void> {
  if (!isSafeToOpenExternally(url)) throw new Error('Only https and mailto links can be opened.');
  await openUrl(url);
}

export async function appVersion(): Promise<string> {
  return getVersion();
}

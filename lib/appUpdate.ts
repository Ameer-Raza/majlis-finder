import Constants from 'expo-constants';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { UPDATE_REPO } from '../constants/config';

export type AvailableUpdate = {
  version: string;
  apkUrl: string;
  notes: string;
};

const SNOOZE_KEY = 'update:snoozeUntil';
const SNOOZE_HOURS = 12;

/** "v1.0.12" -> [1, 0, 12] */
function parseVersion(v: string): number[] {
  return v
    .replace(/^v/i, '')
    .split('.')
    .map((part) => parseInt(part, 10) || 0);
}

export function isNewerVersion(remote: string, local: string): boolean {
  const a = parseVersion(remote);
  const b = parseVersion(local);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff > 0;
  }
  return false;
}

export function installedVersion(): string {
  return Constants.expoConfig?.version ?? '0.0.0';
}

/** Looks at the newest GitHub Release. Returns it only if it is newer than this app. */
export async function checkForUpdate(): Promise<AvailableUpdate | null> {
  if (Platform.OS !== 'android' || __DEV__ || Constants.appOwnership === 'expo') return null;

  const snoozeUntil = Number((await AsyncStorage.getItem(SNOOZE_KEY)) ?? 0);
  if (Date.now() < snoozeUntil) return null;

  try {
    const res = await fetch(`https://api.github.com/repos/${UPDATE_REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return null;
    const release = await res.json();

    const tag: string | undefined = release.tag_name;
    const asset = (release.assets ?? []).find((a: any) => String(a.name).toLowerCase().endsWith('.apk'));
    if (!tag || !asset?.browser_download_url) return null;
    if (!isNewerVersion(tag, installedVersion())) return null;

    return {
      version: tag.replace(/^v/i, ''),
      apkUrl: asset.browser_download_url,
      notes: typeof release.body === 'string' ? release.body : '',
    };
  } catch {
    return null; // offline or rate-limited: just try again next time
  }
}

/** "Later": do not ask again for a few hours. */
export async function snoozeUpdatePrompt(): Promise<void> {
  await AsyncStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_HOURS * 60 * 60 * 1000));
}

/**
 * Downloads the APK inside the app, then opens Android's installer. The new
 * version installs OVER the current one, so nothing needs to be uninstalled
 * and the person stays signed in.
 */
export async function downloadAndInstall(
  update: AvailableUpdate,
  onProgress: (fraction: number) => void
): Promise<void> {
  const target = `${FileSystem.cacheDirectory}update-${update.version}.apk`;
  await FileSystem.deleteAsync(target, { idempotent: true });

  const download = FileSystem.createDownloadResumable(update.apkUrl, target, {}, (p) => {
    if (p.totalBytesExpectedToWrite > 0) onProgress(p.totalBytesWritten / p.totalBytesExpectedToWrite);
  });
  const result = await download.downloadAsync();
  if (!result || result.status !== 200) throw new Error('The download did not finish.');

  const contentUri = await FileSystem.getContentUriAsync(result.uri);
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: contentUri,
    flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
    type: 'application/vnd.android.package-archive',
  });
}

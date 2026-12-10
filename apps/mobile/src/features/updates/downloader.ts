import {
  cacheDirectory,
  createDownloadResumable,
  deleteAsync,
  getContentUriAsync,
  makeDirectoryAsync,
} from "expo-file-system/legacy";

// Updates land in the cache folder: Android may clear it, and the app never
// keeps an OTA file after the install.
const UPDATE_DIR = `${cacheDirectory}updates/`;

export const updateFilePath = (versionCode: number, key: string): string =>
  `${UPDATE_DIR}cue-${versionCode}-${key}.apk`;

export const clearUpdateFiles = async (): Promise<void> => {
  await deleteAsync(UPDATE_DIR, { idempotent: true }).catch(() => {});
};

/**
 * Downloads the APK and reports progress from 0 to 1. A cancelled download
 * leaves no partial file, so the next try starts clean.
 */
export const downloadApk = async (
  url: string,
  path: string,
  onProgress: (fraction: number) => void,
  signal?: { cancelled: boolean },
): Promise<string> => {
  await makeDirectoryAsync(UPDATE_DIR, { intermediates: true }).catch(() => {});
  await deleteAsync(path, { idempotent: true }).catch(() => {});
  const resumable = createDownloadResumable(url, path, {}, (progress) => {
    const total = progress.totalBytesExpectedToWrite;
    if (total > 0) onProgress(progress.totalBytesWritten / total);
  });
  const result = await resumable.downloadAsync();
  if (signal?.cancelled) {
    await deleteAsync(path, { idempotent: true }).catch(() => {});
    throw new Error("The download was cancelled.");
  }
  if (!result?.uri || result.status !== 200) {
    await deleteAsync(path, { idempotent: true }).catch(() => {});
    throw new Error("The download did not finish. Check your connection.");
  }
  onProgress(1);
  return result.uri;
};

/** A content:// address, which is what the Android installer accepts. */
export const contentUriFor = (path: string): Promise<string> =>
  getContentUriAsync(path);

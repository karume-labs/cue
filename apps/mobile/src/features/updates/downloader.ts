import {
  cacheDirectory,
  createDownloadResumable,
  deleteAsync,
  getContentUriAsync,
  makeDirectoryAsync,
} from "expo-file-system/legacy";
import { storage } from "@/features/shared/store/storage";

// Updates land in the cache folder: Android may clear it, and the app never
// keeps an OTA file after the install.
const UPDATE_DIR = `${cacheDirectory}updates/`;

export const updateFilePath = (versionCode: number, key: string): string =>
  `${UPDATE_DIR}cue-${versionCode}-${key}.apk`;

export const clearUpdateFiles = async (): Promise<void> => {
  await deleteAsync(UPDATE_DIR, { idempotent: true }).catch(() => {});
};

export const clearUpdateFile = (path: string): Promise<void> =>
  deleteAsync(path, { idempotent: true }).catch(() => {});

// A download that was cut off (app closed, screen left, network drop) keeps
// its partial file and its resume data, so the next start picks it up instead
// of downloading the whole APK again.
const RESUME_KEY = "cue.update.resume";

interface ResumeRecord {
  path: string;
  resumeData: string;
  written: number;
  total: number;
}

const readResume = (path: string): ResumeRecord | null => {
  try {
    const raw = storage.getString(RESUME_KEY);
    if (!raw) return null;
    const record = JSON.parse(raw) as ResumeRecord;
    return record.path === path ? record : null;
  } catch {
    return null;
  }
};

const saveResume = (record: ResumeRecord): void => {
  try {
    storage.set(RESUME_KEY, JSON.stringify(record));
  } catch {
    // Storage full or unavailable: the next try simply starts clean.
  }
};

export const clearResumeRecord = (): void => {
  try {
    storage.remove(RESUME_KEY);
  } catch {
    // Nothing to clear.
  }
};

/** Shared between the download run and Cancel/Skip, so it can stop the request. */
export interface DownloadCancelToken {
  cancelled: boolean;
  /** Set by downloadApk while a request is running, to pause it at once. */
  stop?: () => void;
}

/**
 * Downloads the APK and reports progress from 0 to 1. A resumed download
 * starts from the saved byte count; a cancelled download leaves no partial
 * file, so Cancel really stops it.
 */
export const downloadApk = async (
  url: string,
  path: string,
  onProgress: (fraction: number, written: number, total: number) => void,
  signal?: DownloadCancelToken,
): Promise<string> => {
  const cancelNow = async (): Promise<never> => {
    await deleteAsync(path, { idempotent: true }).catch(() => {});
    clearResumeRecord();
    throw new Error("The download was cancelled.");
  };
  if (signal?.cancelled) return cancelNow();
  await makeDirectoryAsync(UPDATE_DIR, { intermediates: true }).catch(() => {});
  const saved = readResume(path);
  // Resume data from Android may count bytes from the start of the file or
  // only from this run. Start by assuming the earlier bytes are extra, then
  // drop the offset if the callback reports a larger total.
  let offset = saved?.written ?? 0;
  let firstTick = true;
  let written = offset;
  let total = saved?.total ?? 0;
  if (written > 0 && total > 0) onProgress(written / total, written, total);
  const resumable = createDownloadResumable(
    url,
    path,
    {},
    (progress) => {
      total = progress.totalBytesExpectedToWrite;
      if (firstTick) {
        firstTick = false;
        if (progress.totalBytesWritten >= offset) offset = 0;
      }
      written = Math.min(
        total > 0 ? total : Number.MAX_SAFE_INTEGER,
        offset + progress.totalBytesWritten,
      );
      if (total > 0) onProgress(written / total, written, total);
    },
    saved?.resumeData,
  );
  const stop = () => {
    void resumable.pauseAsync().catch(() => {});
  };
  if (signal) signal.stop = stop;
  try {
    if (signal?.cancelled) return cancelNow();
    const result = await resumable.downloadAsync();
    if (signal?.cancelled) return cancelNow();
    if (!result?.uri || result.status !== 200) {
      throw new Error("The download stopped. Try again to continue.");
    }
    clearResumeRecord();
    onProgress(1, total || written, total || written);
    return result.uri;
  } catch (error) {
    if (signal?.cancelled) return cancelNow();
    // Keep the partial file and resume data so the next try continues.
    const paused = await resumable.pauseAsync().catch(() => null);
    if (paused?.resumeData) {
      saveResume({
        path,
        resumeData: paused.resumeData,
        written,
        total,
      });
    }
    throw error;
  } finally {
    if (signal?.stop === stop) signal.stop = undefined;
  }
};

/** A content:// address, which is what the Android installer accepts. */
export const contentUriFor = (path: string): Promise<string> =>
  getContentUriAsync(path);

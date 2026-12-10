import { Directory, File, Paths } from "expo-file-system";

// Disk cache for TMDB GET responses. Lives in the app cache folder, separate
// from the Cue folder (downloads and backups). Entries are keyed by the path
// and query without the API key, so the key is never written to disk.

const CACHE_DIR_NAME = "tmdb-cache";
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// How long a response stays fresh, by endpoint kind. Older entries are still
// served while a background refresh runs (stale-while-revalidate).
export const ttlForPath = (path: string): number => {
  if (path.startsWith("/discover/") || path.startsWith("/trending/")) {
    return 30 * MINUTE;
  }
  if (path.startsWith("/search/")) return 10 * MINUTE;
  if (path.startsWith("/configuration") || path.startsWith("/genre/")) {
    return 7 * DAY;
  }
  return 6 * HOUR;
};

interface CacheEntry {
  savedAt: number;
  data: unknown;
}

const cacheDir = (): Directory => new Directory(Paths.cache, CACHE_DIR_NAME);

const fileNameFor = (cacheKey: string): string => {
  let hash = 0;
  for (let i = 0; i < cacheKey.length; i++) {
    hash = (hash * 31 + cacheKey.charCodeAt(i)) | 0;
  }
  return `${(hash >>> 0).toString(16)}.json`;
};

const fileFor = (cacheKey: string): File =>
  new File(cacheDir(), fileNameFor(cacheKey));

export const readCache = (
  cacheKey: string,
): { data: unknown; fresh: boolean } | null => {
  try {
    const file = fileFor(cacheKey);
    if (!file.exists) return null;
    const entry = JSON.parse(file.textSync()) as CacheEntry & {
      key?: string;
    };
    // Guard against a hash collision: the stored key must match.
    if (entry.key !== cacheKey) return null;
    return {
      data: entry.data,
      fresh: Date.now() - entry.savedAt < ttlForPath(cacheKey),
    };
  } catch {
    return null;
  }
};

export const writeCache = (cacheKey: string, data: unknown): void => {
  try {
    const dir = cacheDir();
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    const entry = { key: cacheKey, savedAt: Date.now(), data };
    fileFor(cacheKey).write(JSON.stringify(entry));
  } catch (error) {
    console.warn("[TMDB cache] write failed", error);
  }
};

// Total size in bytes of the TMDB cache folder.
export const getTmdbCacheBytes = (): number => {
  try {
    const dir = cacheDir();
    if (!dir.exists) return 0;
    return dir.list().reduce((sum, entry) => {
      if (entry instanceof File) return sum + (entry.size ?? 0);
      return sum;
    }, 0);
  } catch {
    return 0;
  }
};

// Deletes the normal entries but keeps `curated/`, which is the protected
// picks folder, so the curated rows never go empty (J6).
export const clearTmdbCache = (): void => {
  try {
    const dir = cacheDir();
    if (!dir.exists) return;
    for (const entry of dir.list()) {
      if (entry instanceof File) {
        entry.delete();
      } else if (entry.name !== "curated") {
        (entry as Directory).delete();
      }
    }
  } catch (error) {
    console.warn("[TMDB cache] clear failed", error);
  }
};

import { Directory, File, Paths } from "expo-file-system";

export const CACHE_DIR_NAME = "tmdb-cache";

export const MINUTE = 60_000;

export const HOUR = 60 * MINUTE;

export const DAY = 24 * HOUR;

export const ttlForPath = (path: string): number => {
  if (path.startsWith("/discover/") || path.startsWith("/trending/")) {
    return 2 * HOUR;
  }
  if (path.startsWith("/search/")) return 30 * MINUTE;
  if (path.startsWith("/configuration") || path.startsWith("/genre/")) {
    return 7 * DAY;
  }
  return 6 * HOUR;
};

export interface CacheEntry {
  savedAt: number;
  data: unknown;
}

export const cacheDir = (): Directory =>
  new Directory(Paths.cache, CACHE_DIR_NAME);

export const fileNameFor = (cacheKey: string): string => {
  let hash = 0;
  for (let i = 0; i < cacheKey.length; i++) {
    hash = (hash * 31 + cacheKey.charCodeAt(i)) | 0;
  }
  return `${(hash >>> 0).toString(16)}.json`;
};

export const fileFor = (cacheKey: string): File =>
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

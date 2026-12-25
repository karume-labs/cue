import { Directory, File, Paths } from "expo-file-system";

// Disk cache for TMDB GET responses. Lives in the app cache folder, separate
// from the Cue folder (downloads and backups). Entries are keyed by the path
// and query without the API key, so the key is never written to disk.

const CACHE_DIR_NAME = "tmdb-cache";
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// How long a response stays fresh, by endpoint kind. Older entries are still
// served while a background refresh runs (stale-while-revalidate), so a longer
// life here is a longer stretch of reading the same pages from disk: discovery
// and search are opened over and over and move slowly.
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

// The folder grows with every browse, so it is bounded: past the cap the least
// recently written entries go first. Metadata is small, so this is hundreds of
// pages - far more than a long week of browsing reads, and little enough that
// the cache never becomes the thing the storage screen is about.
const MAX_CACHE_BYTES = 24 * 1024 * 1024;
// Sizing the folder lists every entry in it, so the check runs at most this
// often instead of on every write.
const EVICT_CHECK_EVERY_MS = 30_000;
let lastEvictCheckAt = 0;

const evictIfNeeded = (): void => {
  const now = Date.now();
  if (now - lastEvictCheckAt < EVICT_CHECK_EVERY_MS) return;
  lastEvictCheckAt = now;
  try {
    const dir = cacheDir();
    if (!dir.exists) return;
    const files = dir
      .list()
      .filter((entry): entry is File => entry instanceof File);
    let total = files.reduce((sum, file) => sum + (file.size ?? 0), 0);
    if (total <= MAX_CACHE_BYTES) return;
    files.sort((a, b) => (a.modificationTime ?? 0) - (b.modificationTime ?? 0));
    // Stop with headroom, so the next few writes skip this check entirely.
    const target = MAX_CACHE_BYTES * 0.8;
    for (const file of files) {
      if (total <= target) break;
      total -= file.size ?? 0;
      file.delete();
    }
  } catch (error) {
    console.warn("[TMDB cache] trim failed", error);
  }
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

// The cache key has no API key, so the key is never stored on disk.
export const cacheKeyFor = (
  path: string,
  params: Record<string, string | number | undefined> = {},
): string => {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  }
  return `${path}?${query.toString()}`;
};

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
    evictIfNeeded();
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

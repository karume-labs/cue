import { type Directory, File } from "expo-file-system";

import { cacheDir, fileFor } from "@/services/tmdb/cache-helpers";

export { readCache, ttlForPath } from "@/services/tmdb/cache-helpers";

// Disk cache for TMDB GET responses. Lives in the app cache folder, separate
// from the Cue folder (downloads and backups). Entries are keyed by the path
// and query without the API key, so the key is never written to disk.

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

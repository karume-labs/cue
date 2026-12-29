import { getCues } from "@/features/cues/cue-data";
import { TMDB_API_BASE_URL } from "@/lib/constants";
import { cacheKeyFor, readCache, writeCache } from "@/services/tmdb/cache";
import { cueCacheKey, writeCue } from "@/services/tmdb/cue-cache";
import { loadTmdbKey } from "@/services/tmdb-key-store";

// Calls that are already in flight, so a refresh is not started twice.
const inFlight = new Map<string, Promise<unknown>>();

const fetchFromNetwork = async <T>(
  apiKey: string,
  path: string,
  params: Record<string, string | number | undefined>,
  cacheKey: string,
): Promise<T> => {
  const search = new URLSearchParams();
  search.set("api_key", apiKey);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  }

  const response = await fetch(
    `${TMDB_API_BASE_URL}${path}?${search.toString()}`,
  );
  // V2 Step 1 (item 10): request-count baseline for the cache workstream.
  // Tagged so `adb logcat -s ReactNativeJS` can count calls per screen load.
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`TMDB request failed (${response.status}): ${body}`);
  }
  const data = (await response.json()) as T;
  writeCache(cacheKey, data);
  // A Cue detail seen through any screen also lands in the protected folder.
  const cue = getCues().find(
    (entry) => path === `/${entry.type}/${entry.tmdbId}`,
  );
  if (cue) writeCue(cueCacheKey(cue.type, cue.tmdbId), data);
  return data;
};

export const tmdbFetch = async <T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
): Promise<T> => {
  const apiKey = await loadTmdbKey();
  if (!apiKey) {
    throw new Error("TMDB API key is missing. Enter it in Settings.");
  }

  const cacheKey = cacheKeyFor(path, params);

  const cached = readCache(cacheKey);
  if (cached) {
    if (!cached.fresh && !inFlight.has(cacheKey)) {
      // Serve the stale copy now and refresh it in the background.
      const refresh = fetchFromNetwork(apiKey, path, params, cacheKey);
      inFlight.set(cacheKey, refresh);
      refresh.catch(() => undefined).finally(() => inFlight.delete(cacheKey));
    }
    return cached.data as T;
  }

  const pending = inFlight.get(cacheKey);
  if (pending) return pending as Promise<T>;

  const request = fetchFromNetwork<T>(apiKey, path, params, cacheKey);
  inFlight.set(cacheKey, request);
  try {
    return await request;
  } finally {
    inFlight.delete(cacheKey);
  }
};

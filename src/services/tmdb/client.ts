import { CURATED_PICKS } from "@/features/curated/CuratedPicks";
import { TMDB_API_BASE_URL } from "@/lib/constants";
import { loadTmdbKey } from "@/services/TmdbKeyStore";
import { readCache, writeCache } from "@/services/tmdb/cache";
import { curatedKey, writeCurated } from "@/services/tmdb/curatedCache";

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
  console.info(`[TMDB] ${response.status} ${path}`);
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`TMDB request failed (${response.status}): ${body}`);
  }
  const data = (await response.json()) as T;
  writeCache(cacheKey, data);
  // A pick detail seen through any screen also lands in the protected folder.
  const pick = CURATED_PICKS.find(
    (entry) => path === `/${entry.type}/${entry.tmdbId}`,
  );
  if (pick) writeCurated(curatedKey(pick.type, pick.tmdbId), data);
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

  // The cache key has no API key, so the key is never stored on disk.
  const cacheKeyParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      cacheKeyParams.set(key, String(value));
    }
  }
  const cacheKey = `${path}?${cacheKeyParams.toString()}`;

  const cached = readCache(cacheKey);
  if (cached) {
    console.info(`[TMDB] cache ${cached.fresh ? "hit" : "stale"} ${path}`);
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

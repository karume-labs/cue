import { getTmdbEnv } from "@/env";
import type { ShareMeta } from "@/lib/share-meta";

import {
  asObject,
  type JsonObject,
  type MediaType,
  mapApi,
} from "@/lib/tmdb-meta-helpers";

export type { MediaType };

// TMDB metadata for shared-link previews. The server uses the official TMDB
// API with TMDB_API_KEY (v3) or TMDB_READ_ACCESS_TOKEN (v4) from the
// environment. Previews need one of those keys; without one, pages fall back
// to title-only cards.

export interface TmdbOptions {
  season?: number;
  episode?: number;
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const FAILURE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 250;
const FETCH_TIMEOUT_MS = 5000;

interface CacheEntry {
  value: ShareMeta | null;
  expires: number;
}

const cache = new Map<string, CacheEntry>();

const fetchWithTimeout = async (
  url: string,
  headers: Record<string, string>,
): Promise<Response | null> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { headers, signal: controller.signal });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

const apiGet = async (path: string): Promise<JsonObject | null> => {
  const { apiBaseURL, apiKey: key, accessToken: token } = getTmdbEnv();
  if (!key && !token) return null;

  const url = new URL(`${apiBaseURL}${path}`);
  url.searchParams.set("language", "en-US");
  const headers: Record<string, string> = { Accept: "application/json" };
  if (key) url.searchParams.set("api_key", key);
  else headers.Authorization = `Bearer ${token}`;

  const response = await fetchWithTimeout(url.toString(), headers);
  if (!response?.ok) return null;
  try {
    return asObject(await response.json());
  } catch {
    return null;
  }
};

const fetchFromApi = async (
  type: MediaType,
  id: number,
  options: TmdbOptions,
): Promise<ShareMeta | null> => {
  const show = await apiGet(`/${type}/${id}`);
  if (!show) return null;
  let episodeData: JsonObject | null = null;
  if (type === "tv" && options.season && options.episode) {
    episodeData = await apiGet(
      `/tv/${id}/season/${options.season}/episode/${options.episode}`,
    );
  }
  return mapApi(type, show, episodeData, options.season, options.episode);
};

export const fetchMediaMeta = async (
  type: MediaType,
  id: number,
  options: TmdbOptions = {},
): Promise<ShareMeta | null> => {
  if (type !== "movie" && type !== "tv") return null;
  if (!Number.isSafeInteger(id) || id <= 0) return null;

  const season =
    type === "tv" &&
    typeof options.season === "number" &&
    Number.isSafeInteger(options.season) &&
    options.season > 0
      ? options.season
      : undefined;
  const episode =
    type === "tv" &&
    typeof options.episode === "number" &&
    Number.isSafeInteger(options.episode) &&
    options.episode > 0
      ? options.episode
      : undefined;
  const hasEpisode = season != null && episode != null;
  const key = `${type}:${id}:${hasEpisode ? `${season}:${episode}` : ""}`;

  const now = Date.now();
  const cached = cache.get(key);
  if (cached && cached.expires > now) return cached.value;

  let value: ShareMeta | null = null;
  try {
    value = await fetchFromApi(type, id, hasEpisode ? { season, episode } : {});
  } catch {
    value = null;
  }

  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, {
    value,
    expires: now + (value ? CACHE_TTL_MS : FAILURE_TTL_MS),
  });
  return value;
};

import type { ShareMeta } from "@/lib/shareMeta";

// TMDB metadata for shared-link previews. The server uses the official TMDB
// API with TMDB_API_KEY (v3) or TMDB_READ_ACCESS_TOKEN (v4) from the
// environment. Previews need one of those keys; without one, pages fall back
// to title-only cards.

export type MediaType = "movie" | "tv";

export interface TmdbOptions {
  season?: number;
  episode?: number;
}

type JsonObject = Record<string, unknown>;

interface CardDetails {
  title: string;
  label?: string;
  year?: number;
  rating?: number;
  runtime?: number;
  genres?: string;
  overview?: string;
  poster?: string;
  backdrop?: string;
}

const apiBase = (): string =>
  process.env.TMDB_API_BASE_URL?.trim() || "https://api.themoviedb.org/3";
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const FAILURE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 250;
const FETCH_TIMEOUT_MS = 5000;

interface CacheEntry {
  value: ShareMeta | null;
  expires: number;
}

const cache = new Map<string, CacheEntry>();

const asObject = (value: unknown): JsonObject | null =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonObject)
    : null;

const asArray = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : [];

const asString = (value: unknown): string =>
  typeof value === "string" ? value : "";

const asNumber = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

const clamp = (value: string, max: number): string =>
  value.replace(/\s+/g, " ").trim().slice(0, max);

const imagePath = (value: unknown): string | undefined => {
  if (typeof value !== "string") return undefined;
  const clean = value.trim();
  if (!/^\/[A-Za-z0-9_.-]+$/.test(clean) || clean.length > 100)
    return undefined;
  return clean;
};

const yearOf = (value: string): number | undefined => {
  const match = /^(\d{4})/.exec(value.trim());
  if (!match) return undefined;
  const year = Number(match[1]);
  return year >= 1870 && year <= 2100 ? year : undefined;
};

const ratingOf = (value: number): number | undefined => {
  if (value <= 0 || value > 10) return undefined;
  return Math.round(value * 10) / 10;
};

const runtimeOf = (value: number): number | undefined => {
  if (!Number.isFinite(value) || value <= 0) return undefined;
  return Math.min(2000, Math.round(value));
};

const toMeta = (kind: MediaType, details: CardDetails): ShareMeta | null => {
  const title = clamp(details.title, 120);
  if (!title) return null;
  const meta: ShareMeta = {
    n: clamp(details.label ? `${title} · ${details.label}` : title, 120),
    k: kind,
  };
  const year = yearOf(String(details.year ?? ""));
  if (year) meta.y = year;
  const rating = details.rating != null ? ratingOf(details.rating) : undefined;
  if (rating != null) meta.r = rating;
  const runtime =
    details.runtime != null ? runtimeOf(details.runtime) : undefined;
  if (runtime) meta.d = runtime;
  const genres = details.genres ? clamp(details.genres, 80) : "";
  if (genres) meta.g = genres;
  const overview = details.overview ? clamp(details.overview, 600) : "";
  if (overview) meta.o = overview;
  const poster = imagePath(details.poster);
  if (poster) meta.p = poster;
  const backdrop = imagePath(details.backdrop);
  if (backdrop) meta.b = backdrop;
  return meta;
};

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

const apiKey = (): string => process.env.TMDB_API_KEY?.trim() ?? "";
const accessToken = (): string =>
  process.env.TMDB_READ_ACCESS_TOKEN?.trim() ||
  process.env.TMDB_BEARER_TOKEN?.trim() ||
  "";

const apiGet = async (path: string): Promise<JsonObject | null> => {
  const key = apiKey();
  const token = accessToken();
  if (!key && !token) return null;

  const url = new URL(`${apiBase()}${path}`);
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

const mapApi = (
  type: MediaType,
  show: JsonObject,
  episodeData: JsonObject | null,
  season?: number,
  episode?: number,
): ShareMeta | null => {
  const title = asString(type === "tv" ? show.name : show.title);
  if (!title) return null;
  const ep = episodeData;
  const date = asString(
    type === "tv" ? show.first_air_date : show.release_date,
  );
  const showRuntime =
    type === "movie"
      ? asNumber(show.runtime)
      : asNumber(asArray(show.episode_run_time)[0]) ||
        asNumber(asObject(show.last_episode_to_air)?.runtime);
  const episodeRuntime = asNumber(ep?.runtime);
  const episodeRating = asNumber(ep?.vote_average);
  const genres = asArray(show.genres)
    .map((item) => asString(asObject(item)?.name))
    .filter(Boolean)
    .join(", ");
  return toMeta(type, {
    title,
    label:
      type === "tv" && season != null && episode != null
        ? `S${season}E${episode}`
        : undefined,
    year: yearOf(date),
    rating: episodeRating > 0 ? episodeRating : asNumber(show.vote_average),
    runtime: episodeRuntime > 0 ? episodeRuntime : showRuntime,
    genres,
    overview: asString(ep?.overview) || asString(show.overview),
    poster: asString(show.poster_path),
    backdrop: asString(ep?.still_path) || asString(show.backdrop_path),
  });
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

import type { ShareMeta } from "@/lib/share-meta";

export type MediaType = "movie" | "tv";

export type JsonObject = Record<string, unknown>;

export interface CardDetails {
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

export const asObject = (value: unknown): JsonObject | null =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonObject)
    : null;

export const asArray = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : [];

export const asString = (value: unknown): string =>
  typeof value === "string" ? value : "";

export const asNumber = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

export const clamp = (value: string, max: number): string =>
  value.replace(/\s+/g, " ").trim().slice(0, max);

export const imagePath = (value: unknown): string | undefined => {
  if (typeof value !== "string") return undefined;
  const clean = value.trim();
  if (!/^\/[A-Za-z0-9_.-]+$/.test(clean) || clean.length > 100)
    return undefined;
  return clean;
};

export const yearOf = (value: string): number | undefined => {
  const match = /^(\d{4})/.exec(value.trim());
  if (!match) return undefined;
  const year = Number(match[1]);
  return year >= 1870 && year <= 2100 ? year : undefined;
};

export const ratingOf = (value: number): number | undefined => {
  if (value <= 0 || value > 10) return undefined;
  return Math.round(value * 10) / 10;
};

export const runtimeOf = (value: number): number | undefined => {
  if (!Number.isFinite(value) || value <= 0) return undefined;
  return Math.min(2000, Math.round(value));
};

export const toMeta = (
  kind: MediaType,
  details: CardDetails,
): ShareMeta | null => {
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

export const mapApi = (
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

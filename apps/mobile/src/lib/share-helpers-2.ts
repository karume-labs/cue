import { formatRating } from "@/lib/format";
import type { Movie } from "@/types/movie";

export interface ShareMetaPayload {
  n: string;
  k: "movie" | "tv";
  y?: number;
  r?: number;
  d?: number;
  g?: string;
  o?: string;
  p?: string;
  b?: string;
}

export const tmdbImagePath = (url: string | undefined): string | undefined => {
  const match = /image\.tmdb\.org\/t\/p\/[^/]+\/([A-Za-z0-9_.-]+)$/.exec(
    url ?? "",
  );
  return match ? `/${match[1]}` : undefined;
};

export const shareMetaForMovie = (
  movie: Movie,
  season?: number,
  episode?: number,
): ShareMetaPayload => {
  const isEpisode = movie.mediaType === "tv" && season && episode;
  const meta: ShareMetaPayload = {
    n: isEpisode ? `${movie.title} · S${season}E${episode}` : movie.title,
    k: movie.mediaType === "tv" ? "tv" : "movie",
  };
  if (movie.year) meta.y = movie.year;
  const rating = Number(formatRating(movie.rating));
  if (rating > 0) meta.r = rating;
  if (movie.runtime > 0) meta.d = movie.runtime;
  const genres = movie.genres.filter(Boolean).join(", ");
  if (genres) meta.g = genres;
  const overview = (movie.summary || movie.description_full || "").trim();
  if (overview) meta.o = overview.slice(0, 600);
  const poster = tmdbImagePath(movie.large_cover_image);
  if (poster) meta.p = poster;
  const backdrop = tmdbImagePath(movie.background_image);
  if (backdrop) meta.b = backdrop;
  return meta;
};

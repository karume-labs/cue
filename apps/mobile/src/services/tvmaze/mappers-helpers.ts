import type { TvEpisode } from "@/types/movie";

export interface TvMazeEpisode {
  id?: number;
  name?: string | null;
  season?: number | null;
  number?: number | null;
  airdate?: string | null;
  runtime?: number | null;
  rating?: { average?: number | null } | null;
  image?: { medium?: string | null; original?: string | null } | null;
  summary?: string | null;
}

export const ENTITIES: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  nbsp: " ",
  quot: '"',
};

export const plainSummary = (summary?: string | null): string => {
  if (!summary) return "";
  return summary
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/?p>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code: string) => {
      if (code.startsWith("#")) {
        const hex = code[1]?.toLowerCase() === "x";
        const point = hex
          ? Number.parseInt(code.slice(2), 16)
          : Number.parseInt(code.slice(1), 10);
        if (!Number.isFinite(point) || point < 1 || point > 0x10ffff) {
          return match;
        }
        return String.fromCodePoint(point);
      }
      return ENTITIES[code.toLowerCase()] ?? match;
    })
    .replace(/\s+/g, " ")
    .trim();
};

export const toTvMazeEpisode = (
  episode: TvMazeEpisode,
  tmdbSeasonNumber: number,
): TvEpisode | undefined => {
  const id = episode.id;
  const number = episode.number;
  if (typeof id !== "number" || id <= 0) return undefined;
  if (typeof number !== "number" || number <= 0) return undefined;
  return {
    id: -id,
    name: episode.name?.trim() || `Episode ${number}`,
    episodeNumber: number,
    seasonNumber: tmdbSeasonNumber,
    airDate: episode.airdate ?? "",
    overview: plainSummary(episode.summary),
    rating: episode.rating?.average ?? 0,
    runtime: episode.runtime ?? 0,
    stillUrl: episode.image?.medium ?? "",
  };
};

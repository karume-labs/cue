import type { SearchDocument } from "@/features/search/search-scoring";
import type { CachedEpisode } from "@/services/tmdb/cached-episodes";
import type { Movie } from "@/types/movie";

const unique = (values: string[]): string[] => [
  ...new Set(values.map((value) => value.trim()).filter(Boolean)),
];

export const buildSearchDocument = (
  movie: Movie,
  episodes: CachedEpisode[] = [],
  extraKeywords: string[] = [],
): SearchDocument => ({
  movie,
  names: unique([movie.title ?? "", movie.title_english ?? ""]),
  keywords: unique([
    ...(movie.genres ?? []),
    ...(movie.keywords ?? []),
    ...extraKeywords,
  ]),
  episodeTitles: unique(episodes.map((episode) => episode.name)),
  episodeDescriptions: unique(
    episodes.map((episode) => episode.overview ?? ""),
  ),
  descriptions: unique([movie.summary ?? "", movie.description_full ?? ""]),
});

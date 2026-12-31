import { tmdbFetch } from "@/services/tmdb/client";
import { toMovie } from "@/services/tmdb/mappers";
import type {
  TMDBDiscoverResponse,
  TMDBKeywordSearchResponse,
} from "@/services/tmdb/types";
import type { Movie } from "@/types/movie";

export interface KeywordSearchResult {
  keyword: string;
  items: Movie[];
}

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "for",
  "in",
  "of",
  "on",
  "or",
  "the",
  "to",
  "with",
]);

const normalize = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// Finds the best keyword name for a query, then asks TMDB Discover for movies
// and shows tagged with that keyword. A long descriptive query is handled by
// the local meaning search instead, so it makes no keyword request.
export const searchByKeyword = async (
  query: string,
): Promise<KeywordSearchResult> => {
  const data = await tmdbFetch<TMDBKeywordSearchResponse>("/search/keyword", {
    query,
    page: 1,
  });
  const q = normalize(query);
  const words = q
    .split(" ")
    .filter((word) => word.length >= 3 && !STOP_WORDS.has(word));
  const keyword = data.results.find((item) => {
    const name = normalize(item.name);
    if (name === q) return true;
    if (words.length === 0) return false;
    const nameWords = name.split(" ");
    return words.every((word) =>
      nameWords.some((part) => part === word || part.startsWith(word)),
    );
  });
  if (!keyword) return { keyword: "", items: [] };

  const params = {
    page: 1,
    sort_by: "popularity.desc",
    with_keywords: keyword.id,
  };
  const [movieData, tvData] = await Promise.all([
    tmdbFetch<TMDBDiscoverResponse>("/discover/movie", params),
    tmdbFetch<TMDBDiscoverResponse>("/discover/tv", params),
  ]);
  const items: Movie[] = [];
  const seen = new Set<string>();
  const max = Math.max(movieData.results.length, tvData.results.length);
  for (let index = 0; index < max; index++) {
    const movieItem = movieData.results[index];
    const tvItem = tvData.results[index];
    for (const [item, mediaType] of [
      [movieItem, "movie"],
      [tvItem, "tv"],
    ] as const) {
      if (!item) continue;
      const movie = toMovie(item, mediaType);
      if (seen.has(movie.id)) continue;
      seen.add(movie.id);
      items.push(movie);
    }
  }
  return { keyword: keyword.name, items: items.slice(0, 16) };
};

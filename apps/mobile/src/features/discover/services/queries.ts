import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { isDescriptiveQuery } from "@/features/advanced-search/query";
import { discoverKeys } from "@/features/discover/services/queries-helpers";
import {
  fetchDiscoverPage,
  fetchMoreLikeThisPage,
  interleave,
} from "@/features/discover/services/queries-helpers-2";
import {
  fetchSeasonEpisodesWithFallback,
  readCachedSeasonEpisodes,
  recommendationsFor,
  trending,
} from "@/services/tmdb/endpoints";
import { searchByKeyword } from "@/services/tmdb/keyword-search";
import type { MediaType } from "@/types/movie";

export {
  fetchMovieTorrents,
  findSeenMovie,
  useMovieDetailsQuery,
} from "@/features/discover/services/queries-helpers";
export { refetchTorrents } from "@/features/discover/services/queries-helpers-2";
export { discoverKeys, fetchDiscoverPage, fetchMoreLikeThisPage };

export const useDiscoverMoviesQuery = (
  page: number = 1,
  query?: string,
  genre?: string,
) => {
  return useQuery({
    queryKey: discoverKeys.list(page, query, genre),
    queryFn: () => fetchDiscoverPage(page, query, genre),
  });
};

export const useDiscoverMoviesInfiniteQuery = (
  query?: string,
  genre?: string,
) => {
  return useInfiniteQuery({
    queryKey: [
      ...discoverKeys.lists(),
      { query, genre, infinite: true },
    ] as const,
    queryFn: ({ pageParam = 1 }) => fetchDiscoverPage(pageParam, query, genre),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const { movie_count, limit, page_number } = lastPage.data;
      const totalPages = Math.ceil(movie_count / limit);
      if (page_number < totalPages) {
        return page_number + 1;
      }
      return undefined;
    },
  });
};

// Titles tagged with the keyword that best matches a short query. This adds
// shows and movies that match a keyword even when their title does not.
export const useKeywordSearchQuery = (query: string, enabled: boolean) => {
  return useQuery({
    queryKey: [...discoverKeys.lists(), "keyword", query] as const,
    queryFn: () => searchByKeyword(query),
    enabled: enabled && Boolean(query) && !isDescriptiveQuery(query),
    staleTime: 5 * 60_000,
  });
};

// Episode titles + metadata for a single TV season: TMDB, with the episodes
// TMDB lacks filled from TVmaze.
export const useSeasonEpisodesQuery = (
  tmdbId: number,
  season?: number,
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: [...discoverKeys.details(), "season", tmdbId, season] as const,
    queryFn: () => fetchSeasonEpisodesWithFallback(tmdbId, season as number),
    // A season already saved by TMDB draws at once instead of showing the
    // skeleton until the disk read and the key load finish.
    initialData: () =>
      tmdbId && season ? readCachedSeasonEpisodes(tmdbId, season) : undefined,
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60_000,
    enabled: (options?.enabled ?? true) && Boolean(tmdbId && season),
  });
};

// Interleaved trending movies + TV for the Discover rail.
export const useTrendingQuery = () => {
  return useQuery({
    queryKey: ["trending"] as const,
    queryFn: async () => {
      const [movies, tv] = await Promise.all([
        trending("movie"),
        trending("tv"),
      ]);
      return interleave(movies, tv);
    },
    staleTime: 5 * 60_000,
  });
};

export const useRecommendationsQuery = (mediaType: MediaType, id: number) => {
  return useQuery({
    queryKey: [...discoverKeys.details(), "similar", mediaType, id] as const,
    queryFn: () => recommendationsFor(mediaType, id),
    enabled: Boolean(mediaType && id),
    staleTime: 5 * 60_000,
  });
};

export const useMoreLikeThisQuery = (
  mediaType: MediaType,
  tmdbId: number,
  genreNames: string[],
) => {
  // Genre names only change when the title changes, so the key stays stable.
  const genresKey = genreNames.join(",");
  return useInfiniteQuery({
    queryKey: [
      ...discoverKeys.details(),
      "more-like-this",
      mediaType,
      tmdbId,
      genresKey,
    ] as const,
    queryFn: ({ pageParam = 1 }) =>
      fetchMoreLikeThisPage(mediaType, tmdbId, pageParam, genreNames),
    initialPageParam: 1,
    getNextPageParam: (lastPage, _allPages, lastPageParam) =>
      lastPage.hasMore && lastPage.items.length > 0
        ? lastPageParam + 1
        : undefined,
    enabled: Boolean(mediaType && tmdbId),
    staleTime: 5 * 60_000,
  });
};

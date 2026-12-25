import {
  type QueryClient,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { useAppStore } from "@/features/shared/store/useAppStore";
import {
  discoverByGenres,
  discoverMovies,
  discoverTv,
  fetchMediaDetail,
  fetchSeasonEpisodes,
  readCachedSeasonEpisodes,
  recommendationsFor,
  searchMulti,
  similarFor,
  trending,
} from "@/services/tmdb/endpoints";
import { GENRE_IDS, normalizeGenre } from "@/services/tmdb/genres";
import { searchTorrents } from "@/services/torrents/search";
import type { MediaType, Movie, MovieResponse } from "@/types/movie";

const LIMIT = 40;

const interleave = <T>(a: T[], b: T[]): T[] => {
  const result: T[] = [];
  const max = Math.max(a.length, b.length);
  for (let i = 0; i < max; i++) {
    if (i < a.length) result.push(a[i]);
    if (i < b.length) result.push(b[i]);
  }
  return result;
};

export const fetchDiscoverPage = async (
  page: number = 1,
  query?: string,
  genre?: string,
): Promise<MovieResponse> => {
  let items: Movie[] = [];
  let totalPages = 1;

  if (query) {
    const search = await searchMulti(query, page);
    items = search.items;
    totalPages = search.totalPages;
  } else {
    const [movieRes, tvRes] = await Promise.all([
      discoverMovies(page, normalizeGenre(genre)),
      discoverTv(page, normalizeGenre(genre)),
    ]);
    items = interleave(movieRes.items, tvRes.items);
    totalPages = Math.max(movieRes.totalPages, tvRes.totalPages);
  }

  return {
    status: "ok",
    status_message: "",
    data: {
      movie_count: totalPages * LIMIT,
      limit: LIMIT,
      page_number: page,
      movies: items,
    },
  };
};

// Looks for a title the app already holds, so a detail screen can draw at
// once while the full record and the torrent search finish.
const findMovieInValue = (
  value: unknown,
  mediaType: MediaType,
  tmdbId: number,
  depth = 0,
): Movie | undefined => {
  if (!value || typeof value !== "object" || depth > 5) return undefined;
  if (Array.isArray(value)) {
    for (const entry of value) {
      const hit = findMovieInValue(entry, mediaType, tmdbId, depth + 1);
      if (hit) return hit;
    }
    return undefined;
  }
  const record = value as Record<string, unknown>;
  if (
    record.mediaType === mediaType &&
    record.tmdbId === tmdbId &&
    typeof record.title === "string" &&
    typeof record.id === "string"
  ) {
    return record as unknown as Movie;
  }
  for (const child of Object.values(record)) {
    const hit = findMovieInValue(child, mediaType, tmdbId, depth + 1);
    if (hit) return hit;
  }
  return undefined;
};

export const findSeenMovie = (
  queryClient: QueryClient,
  mediaType: MediaType,
  tmdbId: number,
): Movie | undefined => {
  // Lists, search results and recommendations already hold the poster,
  // title, year, rating, genres and summary of every card on screen.
  for (const query of queryClient.getQueryCache().getAll()) {
    const key = query.queryKey;
    if (
      key[0] === "discover" &&
      key[1] === "detail" &&
      key[2] === mediaType &&
      key[3] === tmdbId
    ) {
      continue;
    }
    const hit = findMovieInValue(query.state.data, mediaType, tmdbId);
    if (hit) return hit;
  }
  // Library, downloads and watch history have the title in the saved store.
  const store = useAppStore.getState();
  const fromSaved: unknown[] = [
    store.bookmarks,
    Object.values(store.watchHistory).map((entry) => entry.movie),
    Object.values(store.downloads).map((download) => download.movie),
  ];
  for (const source of fromSaved) {
    const hit = findMovieInValue(source, mediaType, tmdbId);
    if (hit) return hit;
  }
  return undefined;
};

// Torrent search hits several external indexes and can take seconds. It runs
// after the detail record is already on screen, so the page never waits on it.
export const fetchMovieTorrents = async (movie: Movie) => {
  const _started = Date.now();
  try {
    return await searchTorrents(movie);
  } catch (error) {
    console.error("Failed to fetch torrents:", error);
    return [];
  }
};

// Re-runs the torrent search for a single title (used by the empty-state
// "Try again" action in the torrent picker).
export const refetchTorrents = async (movie: Movie): Promise<Movie> => {
  try {
    const torrents = await searchTorrents(movie);
    return { ...movie, torrents };
  } catch (error) {
    console.error("Failed to refetch torrents:", error);
    return movie;
  }
};

export const discoverKeys = {
  all: ["discover"] as const,
  lists: () => [...discoverKeys.all, "list"] as const,
  list: (page: number, query?: string, genre?: string) =>
    [...discoverKeys.lists(), { page, query, genre }] as const,
  details: () => [...discoverKeys.all, "detail"] as const,
  detail: (mediaType: MediaType, id: number) =>
    [...discoverKeys.details(), mediaType, id] as const,
};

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

export const useMovieDetailsQuery = (
  mediaType: MediaType,
  id: number,
  options?: { enabled?: boolean },
) => {
  const queryClient = useQueryClient();
  const enabled = options?.enabled ?? Boolean(mediaType && id);
  const detailQuery = useQuery({
    queryKey: discoverKeys.detail(mediaType, id),
    queryFn: () => fetchMediaDetail(mediaType, id),
    // The title already on the grid draws the page at once; the full record
    // replaces it as soon as the TMDB answer (or its disk copy) arrives.
    // `initialDataUpdatedAt: 0` keeps it stale, so the real fetch still runs.
    initialData: () => findSeenMovie(queryClient, mediaType, id),
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60_000,
    enabled,
  });
  const detail = detailQuery.data;
  const torrentsQuery = useQuery({
    queryKey: [...discoverKeys.detail(mediaType, id), "torrents"] as const,
    queryFn: () => fetchMovieTorrents(detail as Movie),
    // It starts only after the detail record exists, and never holds back
    // the screen: the picker, episode screen and player reuse the result.
    staleTime: 5 * 60_000,
    enabled: enabled && Boolean(detail),
  });
  const data = useMemo(() => {
    if (!detail) return undefined;
    return { ...detail, torrents: torrentsQuery.data ?? detail.torrents ?? [] };
  }, [detail, torrentsQuery.data]);
  const refetch = useCallback(async () => {
    const [result] = await Promise.all([
      detailQuery.refetch(),
      torrentsQuery.refetch(),
    ]);
    return result;
  }, [detailQuery.refetch, torrentsQuery.refetch]);
  return {
    ...detailQuery,
    data,
    refetch,
    isTorrentsLoading: enabled && Boolean(detail) && torrentsQuery.isLoading,
  };
};

// Episode titles + metadata for a single TV season (TMDB).
export const useSeasonEpisodesQuery = (
  tmdbId: number,
  season?: number,
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: [...discoverKeys.details(), "season", tmdbId, season] as const,
    queryFn: () => fetchSeasonEpisodes(tmdbId, season as number),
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

// One page of "More like this": TMDB similar titles, the recommendations on
// the first page, and a genre discovery page when TMDB has few similar titles.
// Every page is deduped and a title already seen never repeats.
export const fetchMoreLikeThisPage = async (
  mediaType: MediaType,
  tmdbId: number,
  page: number,
  genreNames: string[],
): Promise<{ items: Movie[]; hasMore: boolean }> => {
  const [similar, recs] = await Promise.all([
    similarFor(mediaType, tmdbId, page).catch(() => []),
    page === 1 ? recommendationsFor(mediaType, tmdbId).catch(() => []) : [],
  ]);
  let items = [...recs, ...similar];
  if (items.length === 0 && page <= 3) {
    const ids = genreNames
      .map((name) => {
        const entry = GENRE_IDS[normalizeGenre(name) ?? name];
        return entry?.[mediaType];
      })
      .filter((id): id is number => typeof id === "number");
    if (ids.length > 0) {
      items = await discoverByGenres(mediaType, ids, page).catch(() => []);
    }
  }
  const seen = new Set<string>();
  const unique = items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
  return { items: unique, hasMore: page < 10 };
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

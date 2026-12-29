import {
  discoverByGenres,
  discoverMovies,
  discoverTv,
  recommendationsFor,
  searchMulti,
  similarFor,
} from "@/services/tmdb/endpoints";
import { GENRE_IDS, normalizeGenre } from "@/services/tmdb/genres";
import { searchTorrents } from "@/services/torrents/search";
import type { MediaType, Movie, MovieResponse } from "@/types/movie";

export const LIMIT = 40;

export const interleave = <T>(a: T[], b: T[]): T[] => {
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

export const refetchTorrents = async (movie: Movie): Promise<Movie> => {
  try {
    const torrents = await searchTorrents(movie);
    return { ...movie, torrents };
  } catch (error) {
    console.error("Failed to refetch torrents:", error);
    return movie;
  }
};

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

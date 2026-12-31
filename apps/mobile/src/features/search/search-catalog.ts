import { readCatalog } from "@/features/advanced-search/index/catalog";
import { useAppStore } from "@/features/shared/store/use-app-store";
import {
  type CachedEpisode,
  readCachedEpisodes,
} from "@/services/tmdb/cached-episodes";
import type { Movie } from "@/types/movie";

export interface SearchCatalogEntry {
  movie: Movie;
  episodes: CachedEpisode[];
}

const savedMovies = (): Movie[] => {
  const state = useAppStore.getState();
  return [
    ...state.bookmarks,
    ...state.likedShows,
    ...Object.values(state.releaseReminders),
    ...Object.values(state.watchHistory).flatMap((entry) =>
      entry.movie ? [entry.movie] : [],
    ),
    ...Object.values(state.downloads).map((download) => download.movie),
  ];
};

// The local search corpus: every title the index catalogue knows, every title
// the user saved, plus the episode lists already saved in the TMDB cache.
export const readSearchCatalog = (): SearchCatalogEntry[] => {
  const episodes = readCachedEpisodes();
  const byId = new Map<string, Movie>();
  for (const movie of readCatalog().values()) byId.set(movie.id, movie);
  for (const movie of savedMovies()) {
    if (!byId.has(movie.id)) byId.set(movie.id, movie);
  }
  return [...byId.values()].map((movie) => ({
    movie,
    episodes:
      movie.mediaType === "tv" ? (episodes.get(movie.tmdbId) ?? []) : [],
  }));
};

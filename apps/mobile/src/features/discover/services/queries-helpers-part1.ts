import type { QueryClient } from "@tanstack/react-query";
import { getCueMovie } from "@/features/cues/use-cues-data";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { searchTorrents } from "@/services/torrents/search";
import type { MediaType, Movie } from "@/types/movie";

export const isMovie = (value: unknown): value is Movie =>
  typeof value === "object" &&
  value !== null &&
  "mediaType" in value &&
  (value.mediaType === "movie" || value.mediaType === "tv") &&
  "tmdbId" in value &&
  typeof value.tmdbId === "number" &&
  "title" in value &&
  typeof value.title === "string" &&
  "id" in value &&
  typeof value.id === "string";

export const findMovieInValue = (
  value: unknown,
  mediaType: MediaType,
  tmdbId: number,
  depth = 0,
): Movie | undefined => {
  if (!value || typeof value !== "object" || depth > 8) return undefined;
  if (Array.isArray(value)) {
    for (const entry of value) {
      const hit = findMovieInValue(entry, mediaType, tmdbId, depth + 1);
      if (hit) return hit;
    }
    return undefined;
  }
  if (
    isMovie(value) &&
    value.mediaType === mediaType &&
    value.tmdbId === tmdbId
  ) {
    return value;
  }
  for (const child of Object.values(value)) {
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
  // Cues carry the full title record loaded for the listing rows.
  const fromCue = getCueMovie(mediaType, tmdbId);
  if (fromCue) return fromCue;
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
    store.likedShows,
    Object.values(store.releaseReminders),
    Object.values(store.watchHistory).map((entry) => entry.movie),
    Object.values(store.downloads).map((download) => download.movie),
  ];
  for (const source of fromSaved) {
    const hit = findMovieInValue(source, mediaType, tmdbId);
    if (hit) return hit;
  }
  return undefined;
};

export const fetchMovieTorrents = async (movie: Movie) => {
  const _started = Date.now();
  try {
    return await searchTorrents(movie);
  } catch (error) {
    console.error("Failed to fetch torrents:", error);
    return [];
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

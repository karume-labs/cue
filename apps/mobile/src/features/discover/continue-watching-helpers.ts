import type {
  DownloadState,
  WatchHistoryEntry,
} from "@/features/shared/store/types";
import type { Movie } from "@/types/movie";

export interface ContinueWatchingItem {
  movie: Movie;
  /** The episode to resume, for shows. */
  resumeTarget?: { season: number; episode: number };
}

export interface ContinueWatchingSource {
  watchHistory: Record<string, WatchHistoryEntry>;
  hiddenContinueWatching?: string[];
  /** Movies from bookmarks, downloads and Discover, for older entries. */
  fallbackMovies?: Movie[];
  downloads?: Record<string, DownloadState>;
  isOfflineMode?: boolean;
}

export const parseEpisodeKey = (
  key: string,
): { mediaId: string; season: number; episode: number } | null => {
  const match = key.match(/^(.+):s(\d+)e(\d+)$/);
  if (!match) return null;
  const season = Number(match[2]);
  const episode = Number(match[3]);
  if (!season || !episode) return null;
  return { mediaId: match[1], season, episode };
};

export const progressPercent = (entry: WatchHistoryEntry, movie: Movie) => {
  const duration =
    movie.runtime > 0
      ? movie.runtime * 60
      : movie.mediaType === "tv"
        ? 45 * 60
        : 0;
  return duration > 0 ? (entry.currentTime / duration) * 100 : 0;
};

import { isMediaDownloaded } from "@/features/shared/store/selectors";
import type {
  DownloadState,
  WatchHistoryEntry,
} from "@/features/shared/store/types";
import {
  CONTINUE_WATCHING_MAX_PERCENT,
  CONTINUE_WATCHING_MIN_PERCENT,
} from "@/lib/constants";
import type { Movie } from "@/types/movie";

export interface ContinueWatchingItem {
  movie: Movie;
  /** The episode to resume, for shows. */
  resumeTarget?: { season: number; episode: number };
}

export interface ContinueWatchingData {
  movies: Movie[];
  resumeTargets: Record<string, { season: number; episode: number }>;
}

export interface ContinueWatchingSource {
  watchHistory: Record<string, WatchHistoryEntry>;
  hiddenContinueWatching?: string[];
  /** Movies from bookmarks, downloads and Discover, for older entries. */
  fallbackMovies?: Movie[];
  downloads?: Record<string, DownloadState>;
  isOfflineMode?: boolean;
}

// An episode progress key looks like "tv:123:s01e02". Returns the base media
// key ("tv:123") plus the exact episode to resume, or null for movie entries.
const parseEpisodeKey = (
  key: string,
): { mediaId: string; season: number; episode: number } | null => {
  const match = key.match(/^(.+):s(\d+)e(\d+)$/);
  if (!match) return null;
  const season = Number(match[2]);
  const episode = Number(match[3]);
  if (!season || !episode) return null;
  return { mediaId: match[1], season, episode };
};

const progressPercent = (entry: WatchHistoryEntry, movie: Movie) => {
  const duration =
    movie.runtime > 0
      ? movie.runtime * 60
      : movie.mediaType === "tv"
        ? 45 * 60
        : 0;
  return duration > 0 ? (entry.currentTime / duration) * 100 : 0;
};

// The Continue Watching list: the latest in-progress entry per title, newest
// first. A show whose last episode finished offers the next episode, so the
// title stays in the row. Shared by the home carousel and its full page.
export const buildContinueWatching = ({
  watchHistory,
  hiddenContinueWatching = [],
  fallbackMovies = [],
  downloads = {},
  isOfflineMode = false,
}: ContinueWatchingSource): ContinueWatchingData => {
  // Fallback lookup for legacy history entries migrated without a stored movie.
  const allKnownMovies: Record<string, Movie> = {};
  for (const movie of fallbackMovies) {
    allKnownMovies[movie.id] = movie;
  }
  // Auto-marked earlier episodes keep only the show-level movie copy, so
  // read every history entry too instead of losing the title.
  for (const [key, entry] of Object.entries(watchHistory)) {
    if (!entry.movie) continue;
    const mediaId = parseEpisodeKey(key)?.mediaId ?? key;
    if (!allKnownMovies[mediaId]) allKnownMovies[mediaId] = entry.movie;
  }
  const hidden = new Set(hiddenContinueWatching);

  // A show stores one episode slot per watched episode plus a show-level
  // mirror slot. The mirror only repeats the latest write and must never hide
  // the episodes, so entries with episode keys win.
  const episodeMedia = new Set<string>();
  for (const key of Object.keys(watchHistory)) {
    const parsed = parseEpisodeKey(key);
    if (parsed) episodeMedia.add(parsed.mediaId);
  }

  // Latest in-progress entry per title. A show whose last episode finished
  // stays in the row with the next episode, so finishing one episode no
  // longer removes the whole show. Marking an episode watched by hand still
  // removes it.
  const inProgress: Record<
    string,
    ContinueWatchingItem & { updatedAt: number }
  > = {};
  const finishedEpisode: Record<
    string,
    {
      movie: Movie;
      resumeTarget: { season: number; episode: number };
      updatedAt: number;
    }
  > = {};

  for (const [id, entry] of Object.entries(watchHistory)) {
    const parsed = parseEpisodeKey(id);
    const mediaId = parsed?.mediaId ?? id;
    const movie = entry.movie ?? allKnownMovies[mediaId];
    if (!movie) continue;
    // The show-level mirror of a title that has episode entries is ignored:
    // the episodes carry the real state.
    if (!parsed && episodeMedia.has(mediaId)) continue;
    const progress = progressPercent(entry, movie);
    const updatedAt = entry.updatedAt ?? 0;

    if (
      progress > CONTINUE_WATCHING_MIN_PERCENT &&
      progress < CONTINUE_WATCHING_MAX_PERCENT
    ) {
      const current = inProgress[movie.id];
      if (!current || updatedAt >= current.updatedAt) {
        inProgress[movie.id] = {
          movie,
          resumeTarget: parsed
            ? { season: parsed.season, episode: parsed.episode }
            : undefined,
          updatedAt,
        };
      }
      continue;
    }

    // An episode that played to its natural end: offer the next episode.
    if (
      parsed &&
      movie.mediaType === "tv" &&
      progress >= CONTINUE_WATCHING_MAX_PERCENT &&
      !entry.watched
    ) {
      const current = finishedEpisode[movie.id];
      if (!current || updatedAt >= current.updatedAt) {
        finishedEpisode[movie.id] = {
          movie,
          resumeTarget: {
            season: parsed.season,
            episode: parsed.episode + 1,
          },
          updatedAt,
        };
      }
    }
  }

  const entriesOut = new Map<
    string,
    ContinueWatchingItem & { updatedAt: number }
  >();
  for (const [id, item] of Object.entries(inProgress)) {
    entriesOut.set(id, item);
  }
  for (const [id, item] of Object.entries(finishedEpisode)) {
    if (!entriesOut.has(id)) entriesOut.set(id, item);
  }

  const sorted = [...entriesOut.values()].sort(
    (a, b) => b.updatedAt - a.updatedAt,
  );
  const visible = sorted.filter(({ movie }) => {
    if (hidden.has(movie.id)) return false;
    if (isOfflineMode && !isMediaDownloaded(downloads, movie.id)) return false;
    return true;
  });
  const movies = visible.map(({ movie }) => movie);
  const resumeTargets: Record<string, { season: number; episode: number }> = {};
  for (const item of visible) {
    if (item.resumeTarget) resumeTargets[item.movie.id] = item.resumeTarget;
  }
  return { movies, resumeTargets };
};

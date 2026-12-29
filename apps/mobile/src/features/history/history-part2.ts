import type {
  HistoryGroup,
  HistoryItem,
  HistorySeason,
} from "@/features/history/history-part1";
import { pad2 } from "@/features/history/history-part1";
import type {
  HistoryViewMode,
  WatchHistoryEntry,
} from "@/features/shared/store/types";
import { CONTINUE_WATCHING_MAX_PERCENT } from "@/lib/constants";
import type { Movie } from "@/types/movie";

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

/** Runtime in minutes; a show episode falls back to 45 minutes. */
export const runtimeMinutes = (movie: Movie): number =>
  movie.runtime > 0 ? movie.runtime : movie.mediaType === "tv" ? 45 : 0;

/**
 * Turns the stored map into display rows. Episode entries stay separate so the
 * history can list each watched episode. The show-level slot that playback
 * writes alongside an episode is dropped, and stays as the only row for old
 * saves that have no episode keys.
 */
export const buildHistoryItems = (
  watchHistory: Record<string, WatchHistoryEntry>,
  fallbackMovies: Record<string, Movie> = {},
): HistoryItem[] => {
  const episodeMedia = new Set<string>();
  const movieByMedia = new Map<string, Movie>();
  for (const [key, entry] of Object.entries(watchHistory)) {
    const parsed = parseEpisodeKey(key);
    if (parsed) episodeMedia.add(parsed.mediaId);
    if (entry.movie) {
      const mediaKey = parsed?.mediaId ?? key;
      if (!movieByMedia.has(mediaKey)) movieByMedia.set(mediaKey, entry.movie);
    }
  }

  const items: HistoryItem[] = [];
  for (const [key, entry] of Object.entries(watchHistory)) {
    const parsed = parseEpisodeKey(key);
    const mediaKey = parsed?.mediaId ?? key;
    if (!parsed && episodeMedia.has(mediaKey)) continue;
    // Auto-marked episodes keep no movie of their own; the show's one stored
    // copy (or a library/download copy) supplies it for display.
    const movie =
      entry.movie ?? movieByMedia.get(mediaKey) ?? fallbackMovies[mediaKey];
    if (!movie) continue;
    const durationSeconds = runtimeMinutes(movie) * 60;
    const rawProgress =
      durationSeconds > 0 ? (entry.currentTime / durationSeconds) * 100 : 0;
    const progress = Math.max(0, Math.min(100, rawProgress));
    const watched =
      Boolean(entry.watched) || progress >= CONTINUE_WATCHING_MAX_PERCENT;
    items.push({
      key,
      mediaKey,
      movie,
      episode: parsed
        ? {
            season: parsed.season,
            episode: parsed.episode,
            label: `S${pad2(parsed.season)}E${pad2(parsed.episode)}`,
          }
        : undefined,
      currentTime: entry.currentTime,
      durationSeconds,
      progress,
      watched,
      updatedAt: entry.updatedAt ?? 0,
    });
  }
  return items;
};

export const byRecent = (a: HistoryItem, b: HistoryItem): number =>
  b.updatedAt - a.updatedAt;

export const summarizeItems = (items: HistoryItem[]) => {
  const sorted = [...items].sort(byRecent);
  const watchedCount = sorted.filter((item) => item.watched).length;
  const progress =
    sorted.length > 0
      ? Math.round(
          sorted.reduce((sum, item) => sum + item.progress, 0) / sorted.length,
        )
      : 0;
  return {
    sorted,
    watchedCount,
    inProgressCount: sorted.length - watchedCount,
    progress,
    watched: sorted.length > 0 && watchedCount === sorted.length,
    updatedAt: sorted[0]?.updatedAt ?? 0,
    resumeItem: sorted.find((item) => !item.watched),
  };
};

export const seasonSortOrder = (a: HistorySeason, b: HistorySeason): number => {
  if (a.title !== b.title) return a.title.localeCompare(b.title);
  return (a.season ?? 0) - (b.season ?? 0);
};

export const defaultHistoryView = (
  group: HistoryGroup,
  globalMode: HistoryViewMode,
): HistoryViewMode => {
  if (group.kind === "movie") return "show";
  if (globalMode === "franchise") {
    return group.kind === "franchise" ? "franchise" : "show";
  }
  return globalMode;
};

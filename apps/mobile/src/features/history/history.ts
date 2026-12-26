import { franchiseFor } from "@/features/cues/cueData";
import { normalizeQuery } from "@/features/search/engine";
import type {
  HistoryViewMode,
  WatchHistoryEntry,
} from "@/features/shared/store/types";
import { CONTINUE_WATCHING_MAX_PERCENT } from "@/lib/constants";
import type { Movie } from "@/types/movie";

export type { HistoryViewMode } from "@/features/shared/store/types";

export type HistoryMediaFilter = "all" | "movie" | "tv";
export type HistoryStatusFilter = "all" | "in_progress" | "watched";
export type HistorySort = "recent" | "title" | "progress";

export interface HistoryFilters {
  mediaType: HistoryMediaFilter;
  status: HistoryStatusFilter;
  genres: string[];
  sort: HistorySort;
}

export const DEFAULT_HISTORY_FILTERS: HistoryFilters = {
  mediaType: "all",
  status: "all",
  genres: [],
  sort: "recent",
};

export const activeHistoryFilterCount = (filters: HistoryFilters): number => {
  let count = 0;
  if (filters.mediaType !== "all") count += 1;
  if (filters.status !== "all") count += 1;
  if (filters.sort !== "recent") count += 1;
  count += filters.genres.length;
  return count;
};

export interface HistoryEpisode {
  season: number;
  episode: number;
  label: string;
}

export interface HistoryItem {
  /** The storage key for this entry. */
  key: string;
  /** The title key: `movie:123` or `tv:123`. */
  mediaKey: string;
  movie: Movie;
  episode?: HistoryEpisode;
  currentTime: number;
  durationSeconds: number;
  progress: number;
  watched: boolean;
  updatedAt: number;
}

export interface HistoryGroup {
  /** `movie:...`, `show:...` or `franchise:...` */
  key: string;
  kind: "movie" | "show" | "franchise";
  title: string;
  movie: Movie;
  items: HistoryItem[];
  franchiseKey?: string;
  memberTitles: string[];
  /** The latest entry still in progress; absent when everything is watched. */
  resumeItem?: HistoryItem;
  progress: number;
  watched: boolean;
  updatedAt: number;
  watchedCount: number;
  inProgressCount: number;
}

export interface HistorySeason {
  key: string;
  season?: number;
  title: string;
  movie: Movie;
  items: HistoryItem[];
  resumeItem?: HistoryItem;
  progress: number;
  watched: boolean;
  updatedAt: number;
  watchedCount: number;
  inProgressCount: number;
}

export interface HistoryViewOption {
  value: HistoryViewMode;
  label: string;
}

export type HistoryDisplayRow =
  | {
      type: "item";
      key: string;
      item: HistoryItem;
      group?: HistoryGroup;
    }
  | {
      type: "aggregate";
      key: string;
      group: HistoryGroup;
      view: HistoryViewMode;
      options: HistoryViewOption[];
    }
  | {
      type: "header";
      key: string;
      group: HistoryGroup;
      view: HistoryViewMode;
      options: HistoryViewOption[];
    }
  | {
      type: "season";
      key: string;
      group: HistoryGroup;
      season: HistorySeason;
    };

const pad2 = (value: number): string => String(value).padStart(2, "0");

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

/** Runtime in minutes; a show episode falls back to 45 minutes. */
const runtimeMinutes = (movie: Movie): number =>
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

const byRecent = (a: HistoryItem, b: HistoryItem): number =>
  b.updatedAt - a.updatedAt;

const summarizeItems = (items: HistoryItem[]) => {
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

// Top-level grouping. Shows keep every episode of one show together; the
// franchise grouping also brings together every title that shares known
// franchise metadata (for example Rick and Morty and its anime).
export const buildHistoryGroups = (
  items: HistoryItem[],
  groupBy: "show" | "franchise" = "show",
): HistoryGroup[] => {
  const byFranchise = groupBy === "franchise";
  const groups = new Map<
    string,
    {
      key: string;
      kind: "movie" | "show" | "franchise";
      franchiseKey?: string;
      items: HistoryItem[];
    }
  >();

  for (const item of items) {
    const franchise = byFranchise ? franchiseFor(item.movie) : undefined;
    let key: string;
    let kind: "movie" | "show" | "franchise";
    if (franchise) {
      key = `franchise:${franchise}`;
      kind = "franchise";
    } else if (item.movie.mediaType === "tv") {
      key = `show:${item.mediaKey}`;
      kind = "show";
    } else {
      key = `movie:${item.mediaKey}`;
      kind = "movie";
    }
    const existing = groups.get(key);
    if (existing) {
      existing.items.push(item);
    } else {
      groups.set(key, {
        key,
        kind,
        franchiseKey: franchise,
        items: [item],
      });
    }
  }

  return [...groups.values()].map((group) => {
    const summary = summarizeItems(group.items);
    const memberTitles: string[] = [];
    for (const item of summary.sorted) {
      if (!memberTitles.includes(item.movie.title)) {
        memberTitles.push(item.movie.title);
      }
    }
    const movie = summary.sorted[0]?.movie ?? group.items[0].movie;
    return {
      key: group.key,
      kind: group.kind,
      title: memberTitles[0] ?? movie.title,
      movie,
      items: summary.sorted,
      franchiseKey: group.franchiseKey,
      memberTitles,
      resumeItem: summary.resumeItem,
      progress: summary.progress,
      watched: summary.watched,
      updatedAt: summary.updatedAt,
      watchedCount: summary.watchedCount,
      inProgressCount: summary.inProgressCount,
    };
  });
};

const seasonSortOrder = (a: HistorySeason, b: HistorySeason): number => {
  if (a.title !== b.title) return a.title.localeCompare(b.title);
  return (a.season ?? 0) - (b.season ?? 0);
};

export const buildHistorySeasons = (group: HistoryGroup): HistorySeason[] => {
  const seasons = new Map<
    string,
    { key: string; season?: number; items: HistoryItem[] }
  >();
  for (const item of group.items) {
    const season = item.episode?.season;
    const key =
      season != null
        ? `${item.mediaKey}:s${pad2(season)}`
        : `${item.mediaKey}:all`;
    const existing = seasons.get(key);
    if (existing) {
      existing.items.push(item);
    } else {
      seasons.set(key, { key, season, items: [item] });
    }
  }
  return [...seasons.values()]
    .map((seasonGroup) => {
      const summary = summarizeItems(seasonGroup.items);
      const movie = summary.sorted[0]?.movie ?? group.movie;
      return {
        key: seasonGroup.key,
        season: seasonGroup.season,
        title: movie.title,
        movie,
        items: summary.sorted,
        resumeItem: summary.resumeItem,
        progress: summary.progress,
        watched: summary.watched,
        updatedAt: summary.updatedAt,
        watchedCount: summary.watchedCount,
        inProgressCount: summary.inProgressCount,
      };
    })
    .sort(seasonSortOrder);
};

export const historyViewOptions = (
  group: HistoryGroup,
): HistoryViewOption[] => {
  if (group.kind === "franchise") {
    return [
      { value: "franchise", label: "Franchise" },
      { value: "season", label: "Seasons" },
      { value: "episode", label: "Episodes" },
    ];
  }
  if (group.kind === "show") {
    return [
      { value: "show", label: "Whole show" },
      { value: "season", label: "Seasons" },
      { value: "episode", label: "Episodes" },
    ];
  }
  return [];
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

export const resolveHistoryView = (
  group: HistoryGroup,
  globalMode: HistoryViewMode,
  overrides: Record<string, HistoryViewMode>,
): HistoryViewMode => {
  const override = overrides[group.key];
  if (override && historyViewOptions(group).some((o) => o.value === override)) {
    return override;
  }
  return defaultHistoryView(group, globalMode);
};

const byEpisodeOrder = (a: HistoryItem, b: HistoryItem): number => {
  const seasonDiff = (a.episode?.season ?? 0) - (b.episode?.season ?? 0);
  if (seasonDiff !== 0) return seasonDiff;
  const episodeDiff = (a.episode?.episode ?? 0) - (b.episode?.episode ?? 0);
  if (episodeDiff !== 0) return episodeDiff;
  return b.updatedAt - a.updatedAt;
};

export const buildHistoryDisplayRows = (
  groups: HistoryGroup[],
  globalMode: HistoryViewMode,
  overrides: Record<string, HistoryViewMode>,
): HistoryDisplayRow[] => {
  const rows: HistoryDisplayRow[] = [];
  for (const group of groups) {
    if (group.kind === "movie") {
      const item = group.items[0];
      if (item) rows.push({ type: "item", key: group.key, item, group });
      continue;
    }
    const options = historyViewOptions(group);
    const view = resolveHistoryView(group, globalMode, overrides);
    if (view === "show" || view === "franchise") {
      rows.push({
        type: "aggregate",
        key: group.key,
        group,
        view,
        options,
      });
      continue;
    }
    rows.push({
      type: "header",
      key: `${group.key}:header`,
      group,
      view,
      options,
    });
    if (view === "season") {
      for (const season of buildHistorySeasons(group)) {
        rows.push({
          type: "season",
          key: `${group.key}:season:${season.key}`,
          group,
          season,
        });
      }
    } else {
      for (const item of [...group.items].sort(byEpisodeOrder)) {
        rows.push({
          type: "item",
          key: `${group.key}:${item.key}`,
          item,
          group,
        });
      }
    }
  }
  return rows;
};

const matchesGroupQuery = (group: HistoryGroup, query: string): boolean => {
  const normalized = normalizeQuery(query);
  if (!normalized) return true;
  const haystack = normalizeQuery(
    [
      group.title,
      group.memberTitles.join(" "),
      String(group.movie.year ?? ""),
      group.items.flatMap((item) => [
        item.movie.title,
        item.movie.title_english,
        String(item.movie.year ?? ""),
        item.movie.genres.join(" "),
        item.episode?.label ?? "",
        item.episode?.season != null ? `season ${item.episode.season}` : "",
      ]),
    ]
      .flat()
      .filter(Boolean)
      .join(" "),
  );
  return normalized.split(" ").every((word) => haystack.includes(word));
};

export const filterAndSortHistoryGroups = (
  groups: HistoryGroup[],
  filters: HistoryFilters,
  query: string,
): HistoryGroup[] => {
  const filtered = groups.filter((group) => {
    if (
      filters.mediaType !== "all" &&
      !group.items.some((item) => item.movie.mediaType === filters.mediaType)
    ) {
      return false;
    }
    if (filters.status === "watched" && !group.watched) return false;
    if (filters.status === "in_progress" && group.watched) return false;
    if (
      filters.genres.length > 0 &&
      !group.items.some((item) =>
        filters.genres.some((genre) => item.movie.genres.includes(genre)),
      )
    ) {
      return false;
    }
    return matchesGroupQuery(group, query);
  });

  return [...filtered].sort((a, b) => {
    if (filters.sort === "title") {
      return a.title.localeCompare(b.title) || b.updatedAt - a.updatedAt;
    }
    if (filters.sort === "progress") {
      return b.progress - a.progress || b.updatedAt - a.updatedAt;
    }
    return b.updatedAt - a.updatedAt;
  });
};

export const historyDayLabel = (timestamp: number): string => {
  if (!timestamp) return "Earlier";
  const date = new Date(timestamp);
  const now = new Date();
  const startOfDay = (value: Date) =>
    new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
  const dayDiff = Math.round(
    (startOfDay(now) - startOfDay(date)) / (24 * 60 * 60 * 1000),
  );
  if (dayDiff === 0) return "Today";
  if (dayDiff === 1) return "Yesterday";
  if (dayDiff > 1 && dayDiff < 7) {
    return date.toLocaleDateString(undefined, { weekday: "long" });
  }
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
};

export const historyTimeLabel = (timestamp: number): string => {
  if (!timestamp) return "";
  return new Date(timestamp).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
};

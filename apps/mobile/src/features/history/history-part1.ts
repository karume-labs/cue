import type { HistoryViewMode } from "@/features/shared/store/types";
import type { Movie } from "@/types/movie";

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

export const pad2 = (value: number): string => String(value).padStart(2, "0");

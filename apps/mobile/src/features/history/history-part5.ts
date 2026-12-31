import type {
  HistoryFilters,
  HistoryGroup,
} from "@/features/history/history-part1";
import { matchesGroupQuery } from "@/features/history/history-part4";

export const filterAndSortHistoryGroups = (
  groups: HistoryGroup[],
  filters: HistoryFilters,
  query: string,
  semanticMovieIds?: ReadonlySet<string>,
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
    const semanticHit =
      semanticMovieIds != null &&
      (semanticMovieIds.has(group.movie.id) ||
        group.items.some((item) => semanticMovieIds.has(item.movie.id)));
    return matchesGroupQuery(group, query) || semanticHit;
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

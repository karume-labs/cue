import { franchiseFor } from "@/features/cues/cue-data";
import type {
  HistoryGroup,
  HistoryItem,
  HistorySeason,
} from "@/features/history/history-part1";
import { pad2 } from "@/features/history/history-part1";
import {
  seasonSortOrder,
  summarizeItems,
} from "@/features/history/history-part2";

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

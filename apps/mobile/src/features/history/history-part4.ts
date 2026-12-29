import type {
  HistoryDisplayRow,
  HistoryGroup,
  HistoryItem,
  HistoryViewOption,
} from "@/features/history/history-part1";
import { defaultHistoryView } from "@/features/history/history-part2";
import { buildHistorySeasons } from "@/features/history/history-part3";
import { normalizeQuery } from "@/features/search/engine";
import type { HistoryViewMode } from "@/features/shared/store/types";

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

export const byEpisodeOrder = (a: HistoryItem, b: HistoryItem): number => {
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

export const matchesGroupQuery = (
  group: HistoryGroup,
  query: string,
): boolean => {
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

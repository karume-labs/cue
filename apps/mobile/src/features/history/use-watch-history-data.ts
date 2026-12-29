import { useMemo } from "react";
import {
  activeHistoryFilterCount,
  buildHistoryDisplayRows,
  buildHistoryGroups,
  buildHistoryItems,
  filterAndSortHistoryGroups,
  type HistoryFilters,
  type HistoryItem,
  type HistoryViewMode,
} from "@/features/history/history";
import { selectDownloadStatesSignature } from "@/features/shared/store/selectors";
import { useAppStore } from "@/features/shared/store/use-app-store";

export const useWatchHistoryData = (filters: HistoryFilters, query: string) => {
  const watchHistory = useAppStore((state) => state.watchHistory);
  const bookmarks = useAppStore((state) => state.bookmarks);
  const downloadsSignature = useAppStore(selectDownloadStatesSignature);
  const settings = useAppStore((state) => state.settings);

  const enabled = settings.watchHistoryEnabled !== false;
  const preferredQuality = settings.preferredQuality ?? "720p";
  const globalMode: HistoryViewMode = settings.historyViewMode ?? "show";
  const overrides = settings.historyViewOverrides ?? {};

  // Old entries may have no stored Movie. Bookmarks and downloads still carry
  // the full record, so those fill the gap.
  const fallbackMovies = useMemo(() => {
    void downloadsSignature;
    const byId: Record<string, HistoryItem["movie"]> = {};
    for (const movie of bookmarks) byId[movie.id] = movie;
    for (const download of Object.values(useAppStore.getState().downloads)) {
      byId[download.movie.id] = download.movie;
    }
    return byId;
    // downloadsSignature changes only when a download's state or file changes.
  }, [bookmarks, downloadsSignature]);

  const allItems = useMemo(
    () => buildHistoryItems(watchHistory, fallbackMovies),
    [watchHistory, fallbackMovies],
  );
  const allGroups = useMemo(
    () =>
      buildHistoryGroups(
        allItems,
        globalMode === "franchise" ? "franchise" : "show",
      ),
    [allItems, globalMode],
  );
  const groups = useMemo(
    () => filterAndSortHistoryGroups(allGroups, filters, query),
    [allGroups, filters, query],
  );
  const rows = useMemo(
    () => buildHistoryDisplayRows(groups, globalMode, overrides),
    [groups, globalMode, overrides],
  );
  const genres = useMemo(
    () =>
      Array.from(new Set(allItems.flatMap((item) => item.movie.genres))).sort(
        (a, b) => a.localeCompare(b),
      ),
    [allItems],
  );
  const activeFilterCount = activeHistoryFilterCount(filters);
  const isFiltered = activeFilterCount > 0 || query.trim().length > 0;

  return {
    enabled,
    preferredQuality,
    globalMode,
    overrides,
    allItems,
    allGroups,
    groups,
    rows,
    genres,
    isFiltered,
  };
};

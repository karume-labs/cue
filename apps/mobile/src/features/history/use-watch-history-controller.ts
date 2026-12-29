import { useRef, useState } from "react";
import {
  DEFAULT_HISTORY_FILTERS,
  defaultHistoryView,
  type HistoryFilters,
  type HistoryGroup,
  type HistoryItem,
  type HistoryViewMode,
} from "@/features/history/history";
import type { ConfirmState } from "@/features/history/history-confirm-copy";
import {
  playEpisode,
  playMovie,
} from "@/features/media/services/pick-source/play-actions";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { router } from "@/lib/navigation";

export const useWatchHistoryController = () => {
  const updateSettings = useAppStore((state) => state.updateSettings);
  const setWatched = useAppStore((state) => state.setWatched);
  const removeWatchHistoryEntry = useAppStore(
    (state) => state.removeWatchHistoryEntry,
  );
  const clearWatchHistory = useAppStore((state) => state.clearWatchHistory);

  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<HistoryFilters>(
    DEFAULT_HISTORY_FILTERS,
  );
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [resumingKey, setResumingKey] = useState<string | null>(null);
  const resumingRef = useRef<string | null>(null);

  const openDetail = (item: HistoryItem) => {
    router.push(`/media/${item.movie.mediaType}/${item.movie.tmdbId}` as never);
  };

  const resumeItem = async (item: HistoryItem, preferredQuality: string) => {
    if (item.movie.mediaType === "tv") {
      if (item.episode) {
        if (resumingRef.current) return;
        resumingRef.current = item.key;
        setResumingKey(item.key);
        try {
          await playEpisode(
            item.movie,
            item.episode.season,
            item.episode.episode,
            { preferredQuality, resume: true },
          );
        } finally {
          resumingRef.current = null;
          setResumingKey(null);
        }
      } else {
        openDetail(item);
      }
      return;
    }
    playMovie(item.movie, preferredQuality, true);
  };

  const markWatched = (item: HistoryItem) => {
    setWatched(item.key, true, item.movie, item.durationSeconds);
  };

  const markItemsWatched = (items: HistoryItem[]) => {
    for (const item of items) {
      if (!item.watched) {
        setWatched(item.key, true, item.movie, item.durationSeconds);
      }
    }
  };

  const changeGlobalView = (mode: HistoryViewMode) => {
    // A new global view applies to every title again.
    updateSettings({ historyViewMode: mode, historyViewOverrides: {} });
  };

  const changeGroupView = (
    group: HistoryGroup,
    mode: HistoryViewMode,
    globalMode: HistoryViewMode,
    overrides: Record<string, HistoryViewMode>,
  ) => {
    const next = { ...overrides };
    if (mode === defaultHistoryView(group, globalMode)) {
      delete next[group.key];
    } else {
      next[group.key] = mode;
    }
    // Saved with the rest of the settings so the choice survives a new visit.
    updateSettings({ historyViewOverrides: next });
  };

  const confirmDeleteGroup = (
    title: string,
    items: HistoryItem[],
    note?: string,
  ) => {
    setConfirm({
      kind: "delete",
      title,
      keys: items.map((item) => item.key),
      note,
    });
  };

  const resetFilters = () => {
    setFilters(DEFAULT_HISTORY_FILTERS);
    setQuery("");
  };

  const enableTracking = () => updateSettings({ watchHistoryEnabled: true });

  const confirmClear = () => {
    clearWatchHistory();
    setConfirm(null);
  };

  const confirmDelete = (keys: string[]) => {
    for (const key of keys) {
      removeWatchHistoryEntry(key);
    }
    setConfirm(null);
  };

  return {
    query,
    setQuery,
    filters,
    setFilters,
    confirm,
    setConfirm,
    resumingKey,
    openDetail,
    resumeItem,
    markWatched,
    markItemsWatched,
    changeGlobalView,
    changeGroupView,
    confirmDeleteGroup,
    resetFilters,
    enableTracking,
    confirmClear,
    confirmDelete,
  };
};

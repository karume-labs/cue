import { useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { useMovieDetailsQuery } from "@/features/discover/services/queries";
import { parseTargetNumber } from "@/features/media/components/sources-screen-params";
import { useTorrentSelection } from "@/features/media/hooks/use-torrent-selection";
import { useTorrentSourceList } from "@/features/media/hooks/use-torrent-source-list";
import { router } from "@/lib/navigation";

export const useSourcesScreenStatePart = () => {
  const params = useLocalSearchParams<{
    type: string;
    id: string;
    mode?: string;
    season?: string;
    episode?: string;
  }>();
  const mediaType =
    (Array.isArray(params.type) ? params.type[0] : params.type) === "tv"
      ? "tv"
      : "movie";
  const tmdbId = Number(Array.isArray(params.id) ? params.id[0] : params.id);
  const mode: "download" | "stream" =
    (Array.isArray(params.mode) ? params.mode[0] : params.mode) === "download"
      ? "download"
      : "stream";
  const target = {
    season: parseTargetNumber(params.season),
    episode: parseTargetNumber(params.episode),
  };

  const {
    data: movie,
    isLoading,
    isTorrentsLoading,
    refetch,
  } = useMovieDetailsQuery(mediaType, tmdbId);

  const [startingId, setStartingId] = useState<string | null>(null);
  const startingRef = useRef<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const bulkBusyRef = useRef(false);
  const {
    selectionMode,
    selection,
    selectedTorrents,
    toggle: toggleTorrent,
    selectAll: selectAllVisible,
    clear: clearSelection,
    toggleMode: handleToggleSelectionMode,
  } = useTorrentSelection();
  const {
    query,
    setQuery,
    filter,
    setFilter,
    showAllTorrents,
    setShowAllTorrents,
    groups,
    hasTorrents,
    results,
    filteredGroups,
    hasCollapsedTorrents,
    visibleTorrents,
    showFilters,
  } = useTorrentSourceList(movie ?? null, target);

  const handleRetry = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const handleClearTarget = useCallback(() => {
    router.setParams({ season: undefined, episode: undefined });
  }, []);
  return {
    mediaType,
    mode,
    target,
    movie,
    isLoading,
    isTorrentsLoading,
    startingId,
    setStartingId,
    startingRef,
    bulkBusy,
    setBulkBusy,
    bulkBusyRef,
    selectionMode,
    selection,
    selectedTorrents,
    toggleTorrent,
    selectAllVisible,
    clearSelection,
    handleToggleSelectionMode,
    query,
    setQuery,
    filter,
    setFilter,
    showAllTorrents,
    setShowAllTorrents,
    groups,
    hasTorrents,
    results,
    filteredGroups,
    hasCollapsedTorrents,
    visibleTorrents,
    showFilters,
    handleRetry,
    handleClearTarget,
  };
};

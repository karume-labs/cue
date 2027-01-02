import { useCallback, useState } from "react";
import { useSourcesScreenStatePart3 } from "@/features/media/components/use-use-sources-screen-state-part-3";
import { isUnreleased } from "@/features/media/utils/release";
import { toast } from "@/features/shared/store/toast-store";
import { DownloadService } from "@/services/downloads/download-manager";
import type { MovieTorrent } from "@/types/movie";

export { parseTargetNumber } from "@/features/media/components/sources-screen-params";

export const useSourcesScreenState = () => {
  const useSourcesScreenStatePart3Result = useSourcesScreenStatePart3();
  const { mediaType, mode, target } = useSourcesScreenStatePart3Result;
  const { movie, isLoading, isTorrentsLoading } =
    useSourcesScreenStatePart3Result;
  const { startingId, startingRef, bulkBusy } =
    useSourcesScreenStatePart3Result;
  const { setBulkBusy, bulkBusyRef, selectionMode } =
    useSourcesScreenStatePart3Result;
  const { selection, selectedTorrents, toggleTorrent } =
    useSourcesScreenStatePart3Result;
  const { selectAllVisible, clearSelection, handleToggleSelectionMode } =
    useSourcesScreenStatePart3Result;
  const { query, setQuery, filter } = useSourcesScreenStatePart3Result;
  const { setFilter, showAllTorrents, setShowAllTorrents } =
    useSourcesScreenStatePart3Result;
  const { groups, hasTorrents, results } = useSourcesScreenStatePart3Result;
  const { filteredGroups, hasCollapsedTorrents, visibleTorrents } =
    useSourcesScreenStatePart3Result;
  const { showFilters, handleRetry, handleClearTarget } =
    useSourcesScreenStatePart3Result;
  const { handleOpenSeason, handleSelect } = useSourcesScreenStatePart3Result;
  const [sourceActions, setSourceActions] = useState<MovieTorrent | null>(null);
  const [inspectSource, setInspectSource] = useState<MovieTorrent | null>(null);
  const handleSourceMore = useCallback((torrent: MovieTorrent) => {
    setSourceActions(torrent);
  }, []);
  const handleCloseSourceActions = useCallback(() => {
    setSourceActions(null);
  }, []);
  const handleCloseInspect = useCallback(() => {
    setInspectSource(null);
  }, []);
  const handleInspectSource = useCallback((torrent: MovieTorrent) => {
    setSourceActions(null);
    setInspectSource(torrent);
  }, []);
  const handleSourceActionSelect = useCallback(
    (torrent: MovieTorrent, selectedMode: "stream" | "download") => {
      setSourceActions(null);
      handleSelect(torrent, selectedMode);
    },
    [handleSelect],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  const handleBulkDownload = useCallback(() => {
    if (!movie || isUnreleased(movie) || selectedTorrents.length === 0) return;
    if (bulkBusyRef.current || startingRef.current) return;
    bulkBusyRef.current = true;
    setBulkBusy(true);
    const torrents = [...selectedTorrents];
    (async () => {
      let failed = 0;
      const errors: string[] = [];
      try {
        for (const torrent of torrents) {
          try {
            await DownloadService.startTorrentDownload(movie, torrent);
          } catch (error) {
            failed += 1;
            errors.push(error instanceof Error ? error.message : String(error));
          }
        }
      } finally {
        bulkBusyRef.current = false;
        setBulkBusy(false);
        handleToggleSelectionMode();
        const started = torrents.length - failed;
        if (failed > 0) {
          toast(
            errors.length > 0
              ? `${failed} of ${torrents.length} downloads failed · ${errors[0]}`
              : `Could not start ${failed} download${failed > 1 ? "s" : ""}.`,
            "error",
          );
        } else {
          toast(
            `${started} download${started > 1 ? "s" : ""} started.`,
            "success",
          );
        }
      }
    })();
  }, [movie, selectedTorrents, handleToggleSelectionMode]);

  const canSelect = mode === "download" && movie?.mediaType === "tv";
  return {
    bulkBusy,
    canSelect,
    clearSelection,
    filter,
    filteredGroups,
    groups,
    handleBulkDownload,
    handleClearTarget,
    handleActionsSelect: handleSourceActionSelect,
    handleCloseInspect,
    handleCloseSourceActions,
    handleInspectSource,
    handleOpenSeason,
    handleRetry,
    handleSelect,
    handleSourceMore,
    handleToggleSelectionMode,
    hasCollapsedTorrents,
    hasTorrents,
    isLoading,
    isTorrentsLoading,
    mediaType,
    mode,
    movie,
    query,
    results,
    selectAllVisible,
    selectedTorrents,
    selection,
    selectionMode,
    setFilter,
    setQuery,
    setShowAllTorrents,
    showAllTorrents,
    inspectSource,
    showFilters,
    sourceActions,
    startingId,
    target,
    toggleTorrent,
    visibleTorrents,
  };
};

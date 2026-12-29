import { useCallback } from "react";
import { useSourcesScreenStatePart } from "@/features/media/components/use-use-sources-screen-state-part";
import { torrentId } from "@/features/media/utils/torrent-groups";
import { toast } from "@/features/shared/store/toast-store";
import { router } from "@/lib/navigation";
import { DownloadService } from "@/services/downloads/download-manager";
import type { Movie, MovieTorrent } from "@/types/movie";

export const useSourcesScreenStatePart2 = () => {
  const useSourcesScreenStatePartResult = useSourcesScreenStatePart();
  const { mediaType, mode, target } = useSourcesScreenStatePartResult;
  const { movie, isLoading, isTorrentsLoading } =
    useSourcesScreenStatePartResult;
  const { startingId, setStartingId, startingRef } =
    useSourcesScreenStatePartResult;
  const { bulkBusy, setBulkBusy, bulkBusyRef } =
    useSourcesScreenStatePartResult;
  const { selectionMode, selection, selectedTorrents } =
    useSourcesScreenStatePartResult;
  const { toggleTorrent, selectAllVisible, clearSelection } =
    useSourcesScreenStatePartResult;
  const { handleToggleSelectionMode, query, setQuery } =
    useSourcesScreenStatePartResult;
  const { filter, setFilter, showAllTorrents } =
    useSourcesScreenStatePartResult;
  const { setShowAllTorrents, groups, hasTorrents } =
    useSourcesScreenStatePartResult;
  const { results, filteredGroups, hasCollapsedTorrents } =
    useSourcesScreenStatePartResult;
  const { visibleTorrents, showFilters, handleRetry } =
    useSourcesScreenStatePartResult;
  const { handleClearTarget } = useSourcesScreenStatePartResult;
  const handleOpenSeason = useCallback(
    (torrent: MovieTorrent) => {
      if (movie?.mediaType !== "tv") return;
      const season = torrent.season ?? 1;
      router.push({
        pathname: "/media/[type]/[id]/season/[season]",
        params: {
          type: movie.mediaType,
          id: movie.tmdbId,
          season: String(season),
          torrentHash: torrent.hash,
          ...(torrent.magnet
            ? { torrentMagnet: encodeURIComponent(torrent.magnet) }
            : {}),
        },
      });
    },
    [movie],
  );

  // Start one torrent download with an immediate spinner on its row. The lock
  // ignores a second tap until the daemon has accepted this one. A toast
  // confirms the start or reports why it failed.
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  const startOneDownload = useCallback(
    (movie: Movie, torrent: MovieTorrent) => {
      if (startingRef.current || bulkBusyRef.current) return;
      const id = torrentId(torrent);
      startingRef.current = id;
      setStartingId(id);
      DownloadService.startTorrentDownload(movie, torrent)
        .then(() => {
          toast(`Downloading ${movie.title}.`, "success");
        })
        .catch((error) => {
          toast(
            error instanceof Error && error.message
              ? error.message
              : "Could not start this download.",
            "error",
          );
        })
        .finally(() => {
          if (startingRef.current === id) {
            startingRef.current = null;
            setStartingId(null);
          }
        });
    },
    [],
  );
  return {
    mediaType,
    mode,
    target,
    movie,
    isLoading,
    isTorrentsLoading,
    startingId,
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
    handleOpenSeason,
    startOneDownload,
  };
};

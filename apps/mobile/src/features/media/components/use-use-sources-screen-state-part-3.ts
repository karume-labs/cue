import { useCallback } from "react";
import { useSourcesScreenStatePart2 } from "@/features/media/components/use-use-sources-screen-state-part-2";
import { pushToPlayer } from "@/features/media/services/pick-source/route-builder";
import { isUnreleased } from "@/features/media/utils/release";
import { magnetFromHash } from "@/services/torrents/magnet";
import type { MovieTorrent } from "@/types/movie";

export const useSourcesScreenStatePart3 = () => {
  const useSourcesScreenStatePart2Result = useSourcesScreenStatePart2();
  const { mediaType, mode, target } = useSourcesScreenStatePart2Result;
  const { movie, isLoading, isTorrentsLoading } =
    useSourcesScreenStatePart2Result;
  const { startingId, startingRef, bulkBusy } =
    useSourcesScreenStatePart2Result;
  const { setBulkBusy, bulkBusyRef, selectionMode } =
    useSourcesScreenStatePart2Result;
  const { selection, selectedTorrents, toggleTorrent } =
    useSourcesScreenStatePart2Result;
  const { selectAllVisible, clearSelection, handleToggleSelectionMode } =
    useSourcesScreenStatePart2Result;
  const { query, setQuery, filter } = useSourcesScreenStatePart2Result;
  const { setFilter, showAllTorrents, setShowAllTorrents } =
    useSourcesScreenStatePart2Result;
  const { groups, hasTorrents, results } = useSourcesScreenStatePart2Result;
  const { filteredGroups, hasCollapsedTorrents, visibleTorrents } =
    useSourcesScreenStatePart2Result;
  const { showFilters, handleRetry, handleClearTarget } =
    useSourcesScreenStatePart2Result;
  const { handleOpenSeason, startOneDownload } =
    useSourcesScreenStatePart2Result;
  const handleSelect = useCallback(
    (torrent: MovieTorrent, selectedMode: "stream" | "download") => {
      if (!movie || isUnreleased(movie)) return;

      // Season/series packs hold many episodes - stream via the season screen
      // (probes the pack), download the whole pack directly.
      if (
        movie.mediaType === "tv" &&
        (torrent.kind === "season" || torrent.kind === "series")
      ) {
        if (selectedMode === "stream") {
          handleOpenSeason(torrent);
        } else {
          startOneDownload(movie, torrent);
        }
        return;
      }

      if (selectedMode === "stream") {
        const magnet =
          torrent.magnet ?? magnetFromHash(torrent.hash, movie.title);
        // Keep the episode number on the player route so watch history and
        // the catch-up of earlier episodes know which episode is playing.
        const season =
          movie.mediaType === "tv"
            ? (torrent.season ?? target.season)
            : undefined;
        const episode =
          movie.mediaType === "tv"
            ? (torrent.episode ?? target.episode)
            : undefined;
        pushToPlayer(movie, {
          mode: "stream",
          magnet,
          hash: torrent.hash,
          season,
          episode,
        });
        return;
      }

      startOneDownload(movie, torrent);
    },
    [movie, handleOpenSeason, startOneDownload, target.season, target.episode],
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
    handleSelect,
  };
};

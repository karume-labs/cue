import { useMemo } from "react";
import { watchKeyFor } from "@/features/media/services/pick-source/next-episode";
import type { EpisodesSheetProps } from "@/features/player/components/episodes-sheet-props";
import { useEpisodesSheetStatePart2 } from "@/features/player/components/use-episodes-sheet-state-part-2";

export const useEpisodesSheetStatePart = (props: EpisodesSheetProps) => {
  const useEpisodesSheetStatePart2Result = useEpisodesSheetStatePart2(props);
  const { movie, onSelect, activeSeason } = useEpisodesSheetStatePart2Result;
  const { setActiveSeason, episodes, isLoading } =
    useEpisodesSheetStatePart2Result;
  const { searchQuery, setSearchQuery, sortBy } =
    useEpisodesSheetStatePart2Result;
  const { setSortBy, status, setStatus } = useEpisodesSheetStatePart2Result;
  const { picking, setPicking, watchHistory } =
    useEpisodesSheetStatePart2Result;
  const { setWatched, preferredQuality, mediaId } =
    useEpisodesSheetStatePart2Result;
  const { actionEpisode, setActionEpisode, actionsSheetRef } =
    useEpisodesSheetStatePart2Result;
  const { downloadingEpisode, setDownloadingEpisode, scrubbing } =
    useEpisodesSheetStatePart2Result;
  const { setScrubbing, railTop, setRailTop } =
    useEpisodesSheetStatePart2Result;
  const { insets, sheetScrollRef, scrollY } = useEpisodesSheetStatePart2Result;
  const { overlayId, sheetBottom, snapPoints } =
    useEpisodesSheetStatePart2Result;
  const { stickySeasons, renderBackdrop, seasons } =
    useEpisodesSheetStatePart2Result;
  const { watchedSeasons } = useEpisodesSheetStatePart2Result;
  const rows = useMemo(() => {
    if (!episodes) return [];
    let result = [...episodes];
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter(
        (ep) =>
          ep.name?.toLowerCase().includes(q) ||
          String(ep.episodeNumber).includes(q) ||
          (ep.airDate ?? "").includes(q),
      );
    }
    if (status !== "all") {
      result = result.filter((ep) => {
        const entry =
          watchHistory[watchKeyFor(mediaId, activeSeason, ep.episodeNumber)];
        let watched = false;
        if (entry) {
          if (entry.watched) {
            watched = true;
          } else {
            const runtime =
              (ep.runtime > 0 ? ep.runtime : (movie.runtime ?? 0)) * 60;
            watched = runtime > 0 && entry.currentTime / runtime >= 0.95;
          }
        }
        return status === "watched" ? watched : !watched;
      });
    }
    switch (sortBy) {
      case "rating":
        result.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
        break;
      case "date":
        result.sort(
          (a, b) =>
            (b.airDate ?? "").localeCompare(a.airDate ?? "") ||
            b.episodeNumber - a.episodeNumber,
        );
        break;
      default:
        result.sort((a, b) => a.episodeNumber - b.episodeNumber);
        break;
    }
    return result;
  }, [
    episodes,
    searchQuery,
    sortBy,
    status,
    watchHistory,
    mediaId,
    activeSeason,
    movie.runtime,
  ]);
  return {
    movie,
    onSelect,
    activeSeason,
    setActiveSeason,
    episodes,
    isLoading,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    status,
    setStatus,
    picking,
    setPicking,
    watchHistory,
    setWatched,
    preferredQuality,
    mediaId,
    actionEpisode,
    setActionEpisode,
    actionsSheetRef,
    downloadingEpisode,
    setDownloadingEpisode,
    scrubbing,
    setScrubbing,
    railTop,
    setRailTop,
    insets,
    sheetScrollRef,
    scrollY,
    overlayId,
    sheetBottom,
    snapPoints,
    stickySeasons,
    renderBackdrop,
    seasons,
    watchedSeasons,
    rows,
  };
};

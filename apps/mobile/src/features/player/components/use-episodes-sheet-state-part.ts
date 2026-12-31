import { useMemo } from "react";
import { processEpisodes } from "@/features/media/components/season-episode-helpers";
import type { EpisodesSheetProps } from "@/features/player/components/episodes-sheet-props";
import { useEpisodesSheetStatePart2 } from "@/features/player/components/use-episodes-sheet-state-part-2";

export const useEpisodesSheetStatePart = (props: EpisodesSheetProps) => {
  const useEpisodesSheetStatePart2Result = useEpisodesSheetStatePart2(props);
  const { movie, onSelect, activeSeason, searching } =
    useEpisodesSheetStatePart2Result;
  const { setActiveSeason, seasons, episodes, isLoading } =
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
  const { stickySeasons, renderBackdrop, watchedSeasons } =
    useEpisodesSheetStatePart2Result;
  const rows = useMemo(
    () =>
      processEpisodes({
        episodes,
        searchQuery,
        status,
        sortBy,
        mediaId,
        season: activeSeason,
        watchHistory,
        movie,
      }),
    [
      episodes,
      searchQuery,
      sortBy,
      status,
      watchHistory,
      mediaId,
      activeSeason,
      movie,
    ],
  );
  return {
    movie,
    onSelect,
    activeSeason,
    setActiveSeason,
    seasons,
    searching,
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
    watchedSeasons,
    rows,
  };
};

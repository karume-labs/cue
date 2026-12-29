import { useMemo } from "react";
import { watchedSeasonsFor } from "@/features/media/utils/watched-seasons";
import { useEpisodesSheetStatePart } from "@/features/player/components/EpisodesSheetStatePart";
import type { EpisodesSheetProps } from "@/features/player/components/episodes-sheet-props";

export const useEpisodesSheetStatePart2 = (props: EpisodesSheetProps) => {
  const { movie, initialSeason, onSelect } = props;
  const useEpisodesSheetStatePartResult = useEpisodesSheetStatePart(props);
  const { activeSeason, setActiveSeason, episodes } =
    useEpisodesSheetStatePartResult;
  const { isLoading, searchQuery, setSearchQuery } =
    useEpisodesSheetStatePartResult;
  const { sortBy, setSortBy, status } = useEpisodesSheetStatePartResult;
  const { setStatus, picking, setPicking } = useEpisodesSheetStatePartResult;
  const { watchHistory, setWatched, preferredQuality } =
    useEpisodesSheetStatePartResult;
  const { mediaId, actionEpisode, setActionEpisode } =
    useEpisodesSheetStatePartResult;
  const { actionsSheetRef, downloadingEpisode, setDownloadingEpisode } =
    useEpisodesSheetStatePartResult;
  const { scrubbing, setScrubbing, railTop } = useEpisodesSheetStatePartResult;
  const { setRailTop, insets, sheetScrollRef } =
    useEpisodesSheetStatePartResult;
  const { scrollY, overlayId, sheetBottom } = useEpisodesSheetStatePartResult;
  const { snapPoints, stickySeasons, renderBackdrop } =
    useEpisodesSheetStatePartResult;
  const seasonCount = useMemo(() => {
    const tmdb = movie.numberOfSeasons ?? 0;
    const fromTorrents =
      tmdb > 0
        ? Math.max(
            0,
            ...(movie.torrents ?? [])
              .map((torrent) => torrent.season)
              .filter(
                (season): season is number =>
                  season != null && season > 0 && season <= tmdb,
              ),
          )
        : Math.max(
            0,
            ...(movie.torrents ?? [])
              .map((torrent) => torrent.season)
              .filter((season): season is number => season != null),
          );
    return Math.max(tmdb, fromTorrents);
  }, [movie]);

  const seasons =
    seasonCount > 0
      ? Array.from({ length: seasonCount }, (_, index) => index + 1)
      : [initialSeason];

  const watchedSeasons = watchedSeasonsFor({
    mediaId,
    seasons,
    watchHistory,
    episodeRuntimeSeconds: (movie.runtime ?? 0) * 60,
  });

  // Search and sort run on the loaded rows, in memory and off the render of
  // the video: the player keeps playing while the list changes.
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
  };
};

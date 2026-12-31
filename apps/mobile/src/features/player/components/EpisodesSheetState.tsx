import type { ForwardedRef } from "react";
import { useCallback, useEffect } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import {
  episodeIsWatched,
  episodeKeyOf,
  episodeProgressFor,
} from "@/features/media/components/season-episode-helpers";
import { useEpisodeScrubber } from "@/features/media/hooks/use-episode-scrubber";
import type { EpisodesSheetProps } from "@/features/player/components/episodes-sheet-props";
import { useEpisodesSheetStatePart } from "@/features/player/components/use-episodes-sheet-state-part";
import type { TvEpisode } from "@/types/movie";

export type { EpisodesSheetProps } from "@/features/player/components/episodes-sheet-props";

export const EpisodesSheetState = (
  props: EpisodesSheetProps,
  ref: ForwardedRef<BottomSheetModal>,
) => {
  const useEpisodesSheetStatePartResult = useEpisodesSheetStatePart(props);
  const { movie, onSelect, activeSeason } = useEpisodesSheetStatePartResult;
  const { setActiveSeason, episodes, isLoading } =
    useEpisodesSheetStatePartResult;
  const { searchQuery, setSearchQuery, sortBy } =
    useEpisodesSheetStatePartResult;
  const { setSortBy, status, setStatus } = useEpisodesSheetStatePartResult;
  const { picking, setPicking, watchHistory } = useEpisodesSheetStatePartResult;
  const { setWatched, preferredQuality, mediaId } =
    useEpisodesSheetStatePartResult;
  const { actionEpisode, setActionEpisode, actionsSheetRef } =
    useEpisodesSheetStatePartResult;
  const { downloadingEpisode, setDownloadingEpisode, scrubbing } =
    useEpisodesSheetStatePartResult;
  const { setScrubbing, railTop, setRailTop } = useEpisodesSheetStatePartResult;
  const { insets, sheetScrollRef, scrollY } = useEpisodesSheetStatePartResult;
  const { overlayId, sheetBottom, snapPoints } =
    useEpisodesSheetStatePartResult;
  const { stickySeasons, renderBackdrop, seasons, searching } =
    useEpisodesSheetStatePartResult;
  const { watchedSeasons, rows } = useEpisodesSheetStatePartResult;
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  const getScrollY = useCallback(() => scrollY.current, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  const scrollToY = useCallback((y: number, animated: boolean) => {
    sheetScrollRef.current?.scrollTo({ y, animated });
  }, []);
  const scrubber = useEpisodeScrubber({
    episodes: rows,
    showSeason: searching,
    getScrollY,
    scrollToY,
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  useEffect(() => {
    if (rows.length < 8) setScrubbing(false);
  }, [rows.length]);

  const progressFor = (episode: TvEpisode): number | undefined =>
    episodeProgressFor(episode, {
      mediaId,
      season: activeSeason,
      movie,
      watchHistory,
    });

  const isWatched = (episode: TvEpisode): boolean =>
    episodeIsWatched(episode, {
      mediaId,
      season: activeSeason,
      movie,
      watchHistory,
    });

  const pick = (episode: TvEpisode) => {
    if (picking != null) return;
    setPicking(episodeKeyOf(episode, activeSeason));
    // The parent swaps the source; the sheet closes right away so the video
    // stays visible and its spinner says the switch is in progress.
    onSelect(episode.seasonNumber ?? activeSeason, episode.episodeNumber);
    setTimeout(() => setPicking(null), 1200);
  };
  return {
    actionEpisode,
    actionsSheetRef,
    activeSeason,
    downloadingEpisode,
    episodes,
    insets,
    isLoading,
    isWatched,
    mediaId,
    movie,
    overlayId,
    pick,
    picking,
    preferredQuality,
    progressFor,
    railTop,
    ref,
    renderBackdrop,
    rows,
    scrollY,
    scrubber,
    scrubbing,
    searching,
    searchQuery,
    seasons,
    setActionEpisode,
    setActiveSeason,
    setDownloadingEpisode,
    setRailTop,
    setScrubbing,
    setSearchQuery,
    setSortBy,
    setStatus,
    setWatched,
    sheetBottom,
    sheetScrollRef,
    snapPoints,
    sortBy,
    status,
    stickySeasons,
    watchedSeasons,
  };
};

export const useEpisodesSheetState = EpisodesSheetState;

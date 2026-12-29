import type { ForwardedRef } from "react";
import { useCallback, useEffect } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { useEpisodeScrubber } from "@/features/media/hooks/use-episode-scrubber";
import { watchKeyFor } from "@/features/media/services/pick-source/next-episode";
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
  const { stickySeasons, renderBackdrop, seasons } =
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
    getScrollY,
    scrollToY,
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  useEffect(() => {
    if (rows.length < 8) setScrubbing(false);
  }, [rows.length]);

  const progressFor = (episode: TvEpisode): number | undefined => {
    const entry =
      watchHistory[watchKeyFor(mediaId, activeSeason, episode.episodeNumber)];
    if (!entry?.currentTime) return undefined;
    const runtime =
      (episode.runtime > 0 ? episode.runtime : (movie.runtime ?? 0)) * 60;
    if (runtime <= 0) return undefined;
    return Math.min(100, (entry.currentTime / runtime) * 100);
  };

  const isWatched = (episode: TvEpisode): boolean => {
    const entry =
      watchHistory[watchKeyFor(mediaId, activeSeason, episode.episodeNumber)];
    if (!entry) return false;
    if (entry.watched) return true;
    const runtime =
      (episode.runtime > 0 ? episode.runtime : (movie.runtime ?? 0)) * 60;
    return runtime > 0 && entry.currentTime / runtime >= 0.95;
  };

  const pick = (episode: TvEpisode) => {
    if (picking != null) return;
    setPicking(episode.episodeNumber);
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

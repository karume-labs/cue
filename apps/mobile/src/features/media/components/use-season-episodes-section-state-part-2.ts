import { useCallback, useEffect, useMemo } from "react";
import { useLoadMoreOnScrollEnd } from "@/components/layout/ScrollEndView";
import {
  ignoreScroll,
  noScroll,
  PAGE_SIZE,
  type SeasonEpisodesSectionProps,
} from "@/features/media/components/season-episodes-state-shared";
import { useSeasonEpisodesSectionStatePart } from "@/features/media/components/use-season-episodes-section-state-part";
import { useEpisodeScrubber } from "@/features/media/hooks/use-episode-scrubber";
export const useSeasonEpisodesSectionStatePart2 = (
  props: SeasonEpisodesSectionProps,
) => {
  const {
    movie,
    season,
    episodes,
    isLoading,
    loadingEpisode,
    loadingDownloadEpisode,
    onPlayEpisode,
    onDownloadEpisode,
    onOpenSources,
    searchQuery,
    showSeasonBadge,
    status = "all",
    targetEpisode,
    onRevealEpisode,
    onEpisodeCountChange,
    getScrollY,
    scrollToY,
    onScrubRange,
  } = props;
  const useSeasonEpisodesSectionStatePartResult =
    useSeasonEpisodesSectionStatePart(props);
  const { setWatched, mediaId, visibleCount } =
    useSeasonEpisodesSectionStatePartResult;
  const { setVisibleCount, actionEpisode, setActionEpisode } =
    useSeasonEpisodesSectionStatePartResult;
  const { actionsSheetRef, highlightedEpisode, setHighlightedEpisode } =
    useSeasonEpisodesSectionStatePartResult;
  const { handledTarget, targetRowRef, clearHighlight } =
    useSeasonEpisodesSectionStatePartResult;
  const { openActions, progressFor, runtimeSecondsFor } =
    useSeasonEpisodesSectionStatePartResult;
  const { isWatched, processedEpisodes, visibleEpisodes } =
    useSeasonEpisodesSectionStatePartResult;
  const hasMore = visibleCount < processedEpisodes.length;
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  const loadMore = useCallback(() => {
    setVisibleCount((count) =>
      count >= processedEpisodes.length
        ? count
        : Math.min(count + PAGE_SIZE, processedEpisodes.length),
    );
  }, [processedEpisodes.length]);
  useLoadMoreOnScrollEnd(hasMore, loadMore);
  const targetIndex = useMemo(() => {
    if (!targetEpisode) return -1;
    return processedEpisodes.findIndex(
      (episode) => episode.episodeNumber === targetEpisode.episode,
    );
  }, [processedEpisodes, targetEpisode]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  useEffect(() => {
    if (targetIndex < visibleCount) return;
    setVisibleCount(
      Math.max(
        visibleCount,
        Math.ceil((targetIndex + 1) / PAGE_SIZE) * PAGE_SIZE,
      ),
    );
  }, [targetIndex, visibleCount]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  const revealTarget = useCallback(() => {
    if (!targetEpisode || handledTarget.current === targetEpisode.focus) return;
    if (targetIndex < 0 || targetIndex >= visibleCount) return;
    const row = targetRowRef.current;
    if (!row) return;
    handledTarget.current = targetEpisode.focus;
    setHighlightedEpisode(targetEpisode.episode);
    onRevealEpisode?.((callback) => {
      row.measureInWindow((_x, y) => callback(0, y));
    });
  }, [targetEpisode, targetIndex, visibleCount, onRevealEpisode]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  useEffect(() => {
    if (!targetEpisode || handledTarget.current === targetEpisode.focus) return;
    if (targetIndex < 0 || targetIndex >= visibleCount) return;
    const frame = requestAnimationFrame(revealTarget);
    return () => cancelAnimationFrame(frame);
  }, [targetEpisode, targetIndex, visibleCount, revealTarget]);
  const scrubber = useEpisodeScrubber({
    episodes: processedEpisodes,
    showSeason: showSeasonBadge,
    getScrollY: getScrollY ?? noScroll,
    scrollToY: scrollToY ?? ignoreScroll,
    onNeedIndex: (index) => {
      setVisibleCount((count) =>
        count > index ? count : Math.ceil((index + 1) / PAGE_SIZE) * PAGE_SIZE,
      );
    },
    onRangeChange: onScrubRange,
  });
  useEffect(() => {
    onEpisodeCountChange?.(processedEpisodes.length);
  }, [processedEpisodes.length, onEpisodeCountChange]);
  const hasRows = !isLoading && processedEpisodes.length > 0;
  useEffect(() => {
    if (!hasRows) onScrubRange?.(null);
  }, [hasRows, onScrubRange]);
  return {
    movie,
    season,
    episodes,
    isLoading,
    loadingEpisode,
    loadingDownloadEpisode,
    onPlayEpisode,
    onDownloadEpisode,
    onOpenSources,
    searchQuery,
    showSeasonBadge,
    status,
    targetEpisode,
    setWatched,
    mediaId,
    actionEpisode,
    setActionEpisode,
    actionsSheetRef,
    highlightedEpisode,
    targetRowRef,
    clearHighlight,
    openActions,
    progressFor,
    runtimeSecondsFor,
    isWatched,
    processedEpisodes,
    visibleEpisodes,
    hasMore,
    revealTarget,
    scrubber,
  };
};

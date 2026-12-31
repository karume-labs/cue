import type { ForwardedRef } from "react";
import { useImperativeHandle } from "react";
import { View } from "react-native";
import { Skeleton } from "@/components/ui/Skeleton";
import type {
  EpisodeStatusFilter,
  SeasonEpisodesSectionHandle,
  SeasonEpisodesSectionProps,
  SortKey,
} from "@/features/media/components/season-episodes-state-shared";
import { useSeasonEpisodesSectionStatePart2 } from "@/features/media/components/use-season-episodes-section-state-part-2";

export {
  ignoreScroll,
  noScroll,
  PAGE_SIZE,
} from "@/features/media/components/season-episodes-state-shared";
export type {
  EpisodeStatusFilter,
  SeasonEpisodesSectionHandle,
  SeasonEpisodesSectionProps,
  SortKey,
};
export const SORT_LABELS: Record<SortKey, string> = {
  episode: "Episode",
  rating: "Rating",
  date: "Air Date",
};
export const SKELETON_ROWS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
export const EpisodeRowSkeleton = () => (
  <View className="flex-row gap-3 py-3 border-b border-border/40">
    <View className="flex-1 flex-row gap-3">
      <View className="size-24">
        <Skeleton className="size-24 rounded-md" />
        <View className="absolute top-1 left-1">
          <Skeleton className="h-[22px] w-7 rounded-md bg-foreground/20" />
        </View>
      </View>
      <View className="flex-1 justify-center">
        <Skeleton className="h-[22px] w-3/4 rounded-md" />
        <View className="flex-row items-center gap-2 mt-1">
          <Skeleton className="h-6 w-14 rounded-xs" />
          <View className="flex-row items-center gap-1">
            {/* The 11 dp calendar icon before the air date. */}
            <Skeleton className="h-[11px] w-[11px] rounded-md" />
            <Skeleton className="h-[18px] w-16 rounded-md" />
          </View>
        </View>
        <View className="mt-1">
          <Skeleton className="h-[18px] w-full rounded-md" />
          <Skeleton className="h-[18px] w-5/6 rounded-md" />
        </View>
      </View>
    </View>
    <View className="items-center justify-center gap-2">
      <Skeleton className="size-11 rounded-md" />
      <Skeleton className="size-10 rounded-md" />
      <Skeleton className="size-10 rounded-md" />
    </View>
  </View>
);
export const SeasonEpisodesSectionState = (
  props: SeasonEpisodesSectionProps,
  ref: ForwardedRef<SeasonEpisodesSectionHandle>,
) => {
  const useSeasonEpisodesSectionStatePart2Result =
    useSeasonEpisodesSectionStatePart2(props);
  const { movie, season, episodes } = useSeasonEpisodesSectionStatePart2Result;
  const { isLoading, loadingEpisode, loadingDownloadEpisode } =
    useSeasonEpisodesSectionStatePart2Result;
  const { onPlayEpisode, onDownloadEpisode, onOpenSources } =
    useSeasonEpisodesSectionStatePart2Result;
  const { searchQuery, showSeasonBadge, status, targetEpisode } =
    useSeasonEpisodesSectionStatePart2Result;
  const { setWatched, mediaId, actionEpisode } =
    useSeasonEpisodesSectionStatePart2Result;
  const { setActionEpisode, actionsSheetRef, highlightedEpisode } =
    useSeasonEpisodesSectionStatePart2Result;
  const { targetRowRef, clearHighlight, openActions } =
    useSeasonEpisodesSectionStatePart2Result;
  const { progressFor, runtimeSecondsFor, isWatched } =
    useSeasonEpisodesSectionStatePart2Result;
  const { processedEpisodes, visibleEpisodes, hasMore } =
    useSeasonEpisodesSectionStatePart2Result;
  const { revealTarget, scrubber } = useSeasonEpisodesSectionStatePart2Result;
  useImperativeHandle(ref, () => ({
    labelAt: scrubber.labelAt,
    jumpTo: (index, phase) => scrubber.jumpTo(index, phase === "end"),
  }));
  return {
    actionEpisode,
    actionsSheetRef,
    clearHighlight,
    episodes,
    hasMore,
    highlightedEpisode,
    isLoading,
    isWatched,
    loadingDownloadEpisode,
    loadingEpisode,
    mediaId,
    movie,
    onDownloadEpisode,
    onOpenSources,
    onPlayEpisode,
    openActions,
    processedEpisodes,
    progressFor,
    revealTarget,
    runtimeSecondsFor,
    scrubber,
    searchQuery,
    season,
    showSeasonBadge,
    setActionEpisode,
    setWatched,
    status,
    targetEpisode,
    targetRowRef,
    visibleEpisodes,
  };
};
export const useSeasonEpisodesSectionState = SeasonEpisodesSectionState;

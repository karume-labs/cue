import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useCallback, useMemo, useRef, useState } from "react";
import type { ViewInstance } from "react-native";
import {
  episodeIsWatched,
  episodeProgressFor,
  episodeRuntimeSeconds,
  processEpisodes,
} from "@/features/media/components/season-episode-helpers";
import {
  PAGE_SIZE,
  type SeasonEpisodesSectionProps,
} from "@/features/media/components/season-episodes-state-shared";
import { useAppStore } from "@/features/shared/store/use-app-store";
import type { TvEpisode } from "@/types/movie";
export const useSeasonEpisodesSectionStatePart = (
  props: SeasonEpisodesSectionProps,
) => {
  const {
    movie,
    season,
    episodes,
    searchQuery,
    sortBy,
    status = "all",
  } = props;
  const watchHistory = useAppStore((store) => store.watchHistory);
  const setWatched = useAppStore((store) => store.setWatched);
  const mediaId = movie ? `${movie.mediaType}:${movie.tmdbId}` : null;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [actionEpisode, setActionEpisode] = useState<TvEpisode | null>(null);
  const actionsSheetRef = useRef<BottomSheetModal>(null);
  const [highlightedEpisode, setHighlightedEpisode] = useState<number | null>(
    null,
  );
  const handledTarget = useRef<string | null>(null);
  const targetRowRef = useRef<ViewInstance>(null);
  const clearHighlight = useCallback((episodeNumber: number) => {
    setHighlightedEpisode((current) =>
      current === episodeNumber ? null : current,
    );
  }, []);
  const openActions = (episode: TvEpisode) => {
    setActionEpisode(episode);
    actionsSheetRef.current?.present();
  };
  const progressFor = (episode: TvEpisode) =>
    episodeProgressFor(episode, { mediaId, season, watchHistory, movie });
  const runtimeSecondsFor = (episode: TvEpisode) =>
    episodeRuntimeSeconds(episode, movie);
  const isWatched = (episode: TvEpisode) =>
    episodeIsWatched(episode, { mediaId, season, watchHistory, movie });
  const processedEpisodes = useMemo(
    () =>
      processEpisodes({
        episodes,
        searchQuery,
        status,
        sortBy,
        mediaId,
        season,
        watchHistory,
        movie,
      }),
    [
      episodes,
      searchQuery,
      sortBy,
      status,
      mediaId,
      season,
      watchHistory,
      movie,
    ],
  );
  const visibleEpisodes = useMemo(
    () => processedEpisodes.slice(0, visibleCount),
    [processedEpisodes, visibleCount],
  );
  return {
    setWatched,
    mediaId,
    visibleCount,
    setVisibleCount,
    actionEpisode,
    setActionEpisode,
    actionsSheetRef,
    highlightedEpisode,
    setHighlightedEpisode,
    handledTarget,
    targetRowRef,
    clearHighlight,
    openActions,
    progressFor,
    runtimeSecondsFor,
    isWatched,
    processedEpisodes,
    visibleEpisodes,
  };
};

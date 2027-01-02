import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCueRow } from "@/features/cues/use-cues";
import {
  useMovieDetailsQuery,
  useRecommendationsQuery,
} from "@/features/discover/services/queries";
import {
  firstParam,
  positiveIntParam,
} from "@/features/media/components/media-detail-params";
import { useMediaDetailToggles } from "@/features/media/components/use-media-detail-toggles";
import { useMediaSeasons } from "@/features/media/hooks/use-media-seasons";
import { useAppStore } from "@/features/shared/store/use-app-store";
import type { MediaType } from "@/types/movie";
export const useMediaDetailScreenStatePart = () => {
  const {
    type,
    id,
    season: seasonParam,
    episode: episodeParam,
    focus: focusParam,
  } = useLocalSearchParams<{
    type: string;
    id: string;
    season?: string;
    episode?: string;
    focus?: string;
  }>();
  const mediaType: MediaType =
    (Array.isArray(type) ? type[0] : type) === "tv" ? "tv" : "movie";
  const tmdbId = Number(Array.isArray(id) ? id[0] : id);
  const mediaId = `${mediaType}:${tmdbId}`;
  const targetSeason = positiveIntParam(seasonParam);
  const targetEpisodeNumber = positiveIntParam(episodeParam);
  const focus = firstParam(focusParam);
  const insets = useSafeAreaInsets();
  const {
    data: movie,
    isLoading,
    refetch,
    isRefetching,
  } = useMovieDetailsQuery(mediaType, tmdbId);
  const { data: recommendations, isLoading: isRecsLoading } =
    useRecommendationsQuery(mediaType, tmdbId);
  const [pullRefreshing, setPullRefreshing] = useState(false);
  const handlePullRefresh = useCallback(async () => {
    setPullRefreshing(true);
    try {
      await refetch();
    } finally {
      setPullRefreshing(false);
    }
  }, [refetch]);
  const moreLikeThis = useCueRow(recommendations ?? [], {
    contextGenres: movie?.genres,
    allowFinished: true,
  });
  const bookmarks = useAppStore((state) => state.bookmarks);
  const downloads = useAppStore((state) => state.downloads);
  const watchHistory = useAppStore((state) => state.watchHistory);
  const likedShows = useAppStore((state) => state.likedShows);
  const releaseReminders = useAppStore((state) => state.releaseReminders);
  const addReleaseReminder = useAppStore((state) => state.addReleaseReminder);
  const removeReleaseReminder = useAppStore(
    (state) => state.removeReleaseReminder,
  );
  const preferredQuality = useAppStore(
    (state) => state.settings.preferredQuality ?? "720p",
  );
  const [exportResult, setExportResult] = useState<{
    title: string;
    message: string;
    openSettings?: boolean;
  } | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const exportingRef = useRef<string | null>(null);
  const [loadingEpisode, setLoadingEpisode] = useState<string | null>(null);
  const { handleToggleBookmark, handleToggleLiked } =
    useMediaDetailToggles(movie);
  const {
    seasons,
    activeSeason,
    setActiveSeason,
    activeEpisodes,
    episodesLoading,
  } = useMediaSeasons({ movie, tmdbId, mediaId, watchHistory });
  const handledTargetSeason = useRef<string | null>(null);
  useEffect(() => {
    if (targetSeason == null || targetEpisodeNumber == null) return;
    if (!seasons.includes(targetSeason)) return;
    const key = `${targetSeason}:${targetEpisodeNumber}:${focus ?? ""}`;
    if (handledTargetSeason.current === key) return;
    handledTargetSeason.current = key;
    setActiveSeason(targetSeason);
  }, [targetSeason, targetEpisodeNumber, focus, seasons, setActiveSeason]);
  return {
    mediaType,
    tmdbId,
    mediaId,
    targetSeason,
    targetEpisodeNumber,
    focus,
    insets,
    movie,
    isLoading,
    refetch,
    isRefetching,
    isRecsLoading,
    pullRefreshing,
    handlePullRefresh,
    moreLikeThis,
    bookmarks,
    downloads,
    watchHistory,
    likedShows,
    releaseReminders,
    addReleaseReminder,
    removeReleaseReminder,
    preferredQuality,
    exportResult,
    setExportResult,
    exportingId,
    setExportingId,
    exportingRef,
    loadingEpisode,
    setLoadingEpisode,
    handleToggleBookmark,
    handleToggleLiked,
    seasons,
    activeSeason,
    setActiveSeason,
    activeEpisodes,
    episodesLoading,
  };
};

import { useCallback, useMemo, useRef, useState } from "react";
import type { ScrollViewInstance } from "react-native";
import { useWindowDimensions } from "react-native";
import type { SeasonEpisodesSectionHandle } from "@/features/media/components/SeasonEpisodesSection";
import { useMediaDetailScreenStatePart } from "@/features/media/components/use-use-media-detail-screen-state-part";
import { useResponsive } from "@/lib/responsive";
export const useMediaDetailScreenStatePart2 = () => {
  const useMediaDetailScreenStatePartResult = useMediaDetailScreenStatePart();
  const { mediaType, tmdbId, mediaId } = useMediaDetailScreenStatePartResult;
  const { targetSeason, targetEpisodeNumber, focus } =
    useMediaDetailScreenStatePartResult;
  const { insets, movie, isLoading } = useMediaDetailScreenStatePartResult;
  const { refetch, isRefetching, isRecsLoading } =
    useMediaDetailScreenStatePartResult;
  const { pullRefreshing, handlePullRefresh, moreLikeThis } =
    useMediaDetailScreenStatePartResult;
  const { bookmarks, downloads, watchHistory } =
    useMediaDetailScreenStatePartResult;
  const { likedShows, releaseReminders, addReleaseReminder } =
    useMediaDetailScreenStatePartResult;
  const { removeReleaseReminder, preferredQuality, exportResult } =
    useMediaDetailScreenStatePartResult;
  const { setExportResult, exportingId, setExportingId } =
    useMediaDetailScreenStatePartResult;
  const { exportingRef, loadingEpisode, setLoadingEpisode } =
    useMediaDetailScreenStatePartResult;
  const { handleToggleBookmark, handleToggleLiked, seasons } =
    useMediaDetailScreenStatePartResult;
  const { activeSeason, setActiveSeason, activeEpisodes } =
    useMediaDetailScreenStatePartResult;
  const { episodesLoading } = useMediaDetailScreenStatePartResult;
  const episodeTarget = useMemo(() => {
    if (
      targetSeason == null ||
      targetEpisodeNumber == null ||
      activeSeason !== targetSeason
    ) {
      return null;
    }
    return {
      episode: targetEpisodeNumber,
      focus: `${targetSeason}:${targetEpisodeNumber}:${focus ?? ""}`,
    };
  }, [targetSeason, targetEpisodeNumber, activeSeason, focus]);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  const { panes } = useResponsive();
  const { height: windowHeight } = useWindowDimensions();
  const episodesRef = useRef<SeasonEpisodesSectionHandle>(null);
  const [episodeCount, setEpisodeCount] = useState(0);
  const [episodesInView, setEpisodesInView] = useState(false);
  const episodesInViewRef = useRef(false);
  const episodeRange = useRef<{ top: number; height: number } | null>(null);
  const scrollViewHeight = useRef(0);
  const topScrolledRef = useRef(false);
  const [topScrolled, setTopScrolled] = useState(false);
  const revealEpisode = useCallback(
    (measureInWindow: (callback: (x: number, y: number) => void) => void) => {
      measureInWindow((_x, y) => {
        // Leave room for the sticky episode controls above the target row.
        const top = insets.top + 232;
        const next = Math.max(0, scrollY.current + y - top);
        scrollRef.current?.scrollTo({ y: next, animated: true });
      });
    },
    [insets.top],
  );
  const getScrollY = useCallback(() => scrollY.current, []);
  const scrollToY = useCallback((y: number, animated: boolean) => {
    scrollRef.current?.scrollTo({ y, animated });
  }, []);
  const updateEpisodesInView = useCallback(() => {
    const range = episodeRange.current;
    const viewport = scrollViewHeight.current || windowHeight;
    const y = scrollY.current;
    const next = Boolean(
      range &&
        range.height > 0 &&
        y + viewport > range.top + 64 &&
        y < range.top + range.height - 64,
    );
    if (next === episodesInViewRef.current) return;
    episodesInViewRef.current = next;
    setEpisodesInView(next);
  }, [windowHeight]);
  const handleScrubRange = useCallback(
    (range: { top: number; height: number } | null) => {
      episodeRange.current = range;
      updateEpisodesInView();
    },
    [updateEpisodesInView],
  );
  return {
    mediaType,
    tmdbId,
    mediaId,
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
    episodeTarget,
    scrollRef,
    scrollY,
    panes,
    episodesRef,
    episodeCount,
    setEpisodeCount,
    episodesInView,
    scrollViewHeight,
    topScrolledRef,
    topScrolled,
    setTopScrolled,
    revealEpisode,
    getScrollY,
    scrollToY,
    updateEpisodesInView,
    handleScrubRange,
  };
};

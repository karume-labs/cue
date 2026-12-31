import { useState } from "react";
import { useMediaDetailScreenStatePart2 } from "@/features/media/components/use-use-media-detail-screen-state-part-2";
import { useMediaDetailActions } from "@/features/media/hooks/use-media-detail-actions";

export {
  firstParam,
  positiveIntParam,
} from "@/features/media/components/media-detail-params";

export const useMediaDetailScreenState = () => {
  const [focusMode, setFocusMode] = useState(false);
  const useMediaDetailScreenStatePart2Result = useMediaDetailScreenStatePart2();
  const { mediaType, tmdbId, mediaId } = useMediaDetailScreenStatePart2Result;
  const { insets, movie, isLoading } = useMediaDetailScreenStatePart2Result;
  const { refetch, isRefetching, isRecsLoading } =
    useMediaDetailScreenStatePart2Result;
  const { pullRefreshing, handlePullRefresh, moreLikeThis } =
    useMediaDetailScreenStatePart2Result;
  const { bookmarks, downloads, watchHistory } =
    useMediaDetailScreenStatePart2Result;
  const { likedShows, releaseReminders, addReleaseReminder } =
    useMediaDetailScreenStatePart2Result;
  const { removeReleaseReminder, preferredQuality, exportResult } =
    useMediaDetailScreenStatePart2Result;
  const { setExportResult, exportingId, setExportingId } =
    useMediaDetailScreenStatePart2Result;
  const { exportingRef, loadingEpisode, setLoadingEpisode } =
    useMediaDetailScreenStatePart2Result;
  const { handleToggleBookmark, handleToggleLiked, seasons } =
    useMediaDetailScreenStatePart2Result;
  const { activeSeason, setActiveSeason, activeEpisodes } =
    useMediaDetailScreenStatePart2Result;
  const { episodesLoading, episodeTarget, scrollRef } =
    useMediaDetailScreenStatePart2Result;
  const { scrollY, panes, episodesRef } = useMediaDetailScreenStatePart2Result;
  const { episodeCount, setEpisodeCount, episodesInView } =
    useMediaDetailScreenStatePart2Result;
  const { scrollViewHeight, topScrolledRef, topScrolled } =
    useMediaDetailScreenStatePart2Result;
  const { setTopScrolled, revealEpisode, getScrollY } =
    useMediaDetailScreenStatePart2Result;
  const { scrollToY, updateEpisodesInView, handleScrubRange } =
    useMediaDetailScreenStatePart2Result;
  const {
    isPlayLoading,
    isDownloadLoading,
    loadingDownloadEpisode,
    primaryPlayLabel,
    primaryPlayDisabled,
    playEpisodeRef,
    handlePrimaryPlay,
    handleDownloadEpisode,
    handleOpenEpisodeSources,
    handleDownloadPress,
  } = useMediaDetailActions({
    movie,
    mediaId,
    seasons,
    activeSeason,
    activeEpisodes,
    preferredQuality,
    setLoadingEpisode,
  });

  // A failed fetch must not leave the skeleton pulsing: it would promise a page
  // that is never coming. The error screen keeps the back button and the retry.

  // The scroll view fills the window, so the quick-scroll bar can sit in the
  // side padding without covering the rows or the tablet side pane.
  return {
    activeEpisodes,
    activeSeason,
    addReleaseReminder,
    bookmarks,
    downloads,
    episodeCount,
    episodeTarget,
    episodesInView,
    episodesLoading,
    episodesRef,
    exportResult,
    exportingId,
    exportingRef,
    focusMode,
    getScrollY,
    handleDownloadEpisode,
    handleDownloadPress,
    handleOpenEpisodeSources,
    handlePrimaryPlay,
    handlePullRefresh,
    handleScrubRange,
    handleToggleBookmark,
    handleToggleLiked,
    insets,
    isDownloadLoading,
    isLoading,
    isPlayLoading,
    isRecsLoading,
    isRefetching,
    likedShows,
    loadingDownloadEpisode,
    loadingEpisode,
    mediaType,
    moreLikeThis,
    movie,
    panes,
    playEpisodeRef,
    primaryPlayDisabled,
    primaryPlayLabel,
    pullRefreshing,
    refetch,
    releaseReminders,
    removeReleaseReminder,
    revealEpisode,
    scrollRef,
    scrollToY,
    scrollViewHeight,
    scrollY,
    seasons,
    setActiveSeason,
    setEpisodeCount,
    setExportResult,
    setExportingId,
    setFocusMode,
    setTopScrolled,
    tmdbId,
    topScrolled,
    topScrolledRef,
    updateEpisodesInView,
    watchHistory,
  };
};

import * as Haptics from "expo-haptics";
import {
  downloadFromCard,
  playFromCard,
  playShowFromCard,
  showCardTarget,
} from "@/components/core/movie-card-source-actions";
import type {
  MovieCardProps,
  ResumeTarget,
} from "@/components/core/movie-card-types";
import { useMovieCardComponentStatePart } from "@/components/core/use-movie-card-component-state-part";
import { findLocalEpisodeDownload } from "@/features/media/services/pick-source/next-episode";
import { pushToPlayer } from "@/features/media/services/pick-source/route-builder";
import { toast } from "@/features/shared/store/toast-store";
import { toastUndoRedo } from "@/features/shared/store/toast-undo-redo";
import { useAppStore } from "@/features/shared/store/use-app-store";

export const useMovieCardComponentStatePart2 = (props: MovieCardProps) => {
  const { movie, resumeTarget, isCue, onRemove } = props;
  const useMovieCardComponentStatePartResult =
    useMovieCardComponentStatePart(props);
  const { colors, openPickMenu, toggleBookmark } =
    useMovieCardComponentStatePartResult;
  const { toggleLiked, isLiked, preferredQuality } =
    useMovieCardComponentStatePartResult;
  const { isBookmarked, isResolving, setIsResolving } =
    useMovieCardComponentStatePartResult;
  const { resolvingRef, setCardWidth, showRuntime } =
    useMovieCardComponentStatePartResult;
  const { newEpisode, hasTopLeftBadge, isOffline } =
    useMovieCardComponentStatePartResult;
  const { isBusyDownloading, downloadProgress, progress } =
    useMovieCardComponentStatePartResult;
  const { resumeInfo, releaseYear, isInProgress } =
    useMovieCardComponentStatePartResult;
  const { isWatched, coverUri, openDetail } =
    useMovieCardComponentStatePartResult;
  const { playLocal } = useMovieCardComponentStatePartResult;
  const handlePlayShowEpisode = async (resumeTarget?: ResumeTarget) => {
    if (movie.mediaType !== "tv") return;
    if (resolvingRef.current) return;
    const target = showCardTarget(resumeTarget);
    const downloads = useAppStore.getState().downloads;
    const local = findLocalEpisodeDownload(
      movie,
      target.season,
      target.episode,
      downloads,
    );
    if (local) {
      pushToPlayer(movie, {
        mode: "local",
        downloadId: local.id,
        season: target.season,
        episode: target.episode,
      });
      return;
    }
    resolvingRef.current = true;
    setIsResolving(true);
    try {
      await playShowFromCard({ movie, preferredQuality, resumeTarget });
    } catch (error) {
      toast(
        error instanceof Error && error.message
          ? error.message
          : "Could not play this episode.",
        "error",
      );
    } finally {
      resolvingRef.current = false;
      setIsResolving(false);
    }
  };

  const handleWatch = () => {
    if (movie.mediaType === "tv") {
      // Continue Watching resumes its episode; a new show starts at S1E1.
      // The poster is the door to the detail screen for choosing an episode.
      void handlePlayShowEpisode(resumeTarget);
      return;
    }
    if (isOffline) {
      playLocal();
      return;
    }
    // In-progress movies resume straight into the player, which seeks to the
    // saved position automatically. Movies auto-pick a healthy source.
    playFromCard(movie, preferredQuality, isInProgress);
  };

  const handleDownload = () => {
    if (isOffline) {
      playLocal();
      return;
    }
    downloadFromCard({ movie, preferredQuality, resumeTarget });
  };

  const handleToggleLike = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const wasLiked = useAppStore
      .getState()
      .likedShows.some((item) => item.id === movie.id);
    toggleLiked(movie);
    toastUndoRedo({
      message: wasLiked ? "Removed from liked shows." : "Added to liked shows.",
      kind: wasLiked ? "info" : "success",
      undoneMessage: wasLiked
        ? "Added to liked shows."
        : "Removed from liked shows.",
      undoneKind: wasLiked ? "success" : "info",
      onUndo: () => toggleLiked(movie),
      onRedo: () => toggleLiked(movie),
    });
  };
  return {
    movie,
    resumeTarget,
    isCue,
    onRemove,
    colors,
    openPickMenu,
    toggleBookmark,
    isLiked,
    isBookmarked,
    isResolving,
    setCardWidth,
    showRuntime,
    newEpisode,
    hasTopLeftBadge,
    isOffline,
    isBusyDownloading,
    downloadProgress,
    progress,
    resumeInfo,
    releaseYear,
    isInProgress,
    isWatched,
    coverUri,
    openDetail,
    handleWatch,
    handleDownload,
    handleToggleLike,
  };
};

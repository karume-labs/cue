import { useRef, useState } from "react";
import type { MovieCardProps } from "@/components/core/movie-card-types";
import { isNewEpisode } from "@/features/cues/new-episode";
import { useCueMenu } from "@/features/cues/use-cue-menu";
import { watchKeyFor } from "@/features/media/services/pick-source/next-episode";
import { episodeLabel } from "@/features/moments/group-by-media";
import { useAppStore } from "@/features/shared/store/use-app-store";
import {
  CONTINUE_WATCHING_MAX_PERCENT,
  CONTINUE_WATCHING_MIN_PERCENT,
} from "@/lib/constants";
import { router } from "@/lib/navigation";
import { useThemeColors } from "@/lib/use-theme-colors";
export const useMovieCardComponentStatePart = (props: MovieCardProps) => {
  const { movie, onPress, resumeTarget, showResumeInfo, isCue } = props;
  const colors = useThemeColors();
  const openPickMenu = useCueMenu();
  const progressKey =
    resumeTarget && movie.mediaType === "tv"
      ? watchKeyFor(movie.id, resumeTarget.season, resumeTarget.episode)
      : movie.id;
  const toggleBookmark = useAppStore((state) => state.toggleBookmark);
  const toggleLiked = useAppStore((state) => state.toggleLiked);
  const isLiked = useAppStore((state) =>
    state.likedShows.some((item) => item.id === movie.id),
  );
  const preferredQuality = useAppStore(
    (state) => state.settings.preferredQuality ?? "720p",
  );
  const isBookmarked = useAppStore((state) =>
    state.bookmarks.some((b) => b.id === movie.id),
  );
  const completeDownloadId = useAppStore((state) => {
    for (const key in state.downloads) {
      const download = state.downloads[key];
      if (download.movie.id === movie.id && download.state === "complete") {
        return download.id;
      }
    }
    return null;
  });
  const activeDownloadView = useAppStore((state) => {
    let pausedProgress: number | null = null;
    for (const key in state.downloads) {
      const download = state.downloads[key];
      if (download.movie.id !== movie.id) continue;
      if (download.state === "downloading" || download.state === "queued") {
        return `${download.state}:${download.progress}`;
      }
      if (download.state === "paused" && pausedProgress == null) {
        pausedProgress = download.progress;
      }
    }
    return pausedProgress != null ? `paused:${pausedProgress}` : "";
  });
  const currentTime = useAppStore(
    (state) => state.watchHistory[progressKey]?.currentTime || 0,
  );
  const [isResolving, setIsResolving] = useState(false);
  const resolvingRef = useRef(false);
  const [cardWidth, setCardWidth] = useState(0);
  const showRuntime = movie.runtime > 0 && cardWidth >= 168;
  const newEpisode = isNewEpisode(movie);
  const hasTopLeftBadge = Boolean(isCue || newEpisode);
  const isOffline = completeDownloadId != null;
  const isBusyDownloading = activeDownloadView.length > 0;
  const downloadProgress = isBusyDownloading
    ? Number(activeDownloadView.split(":")[1])
    : undefined;
  const duration =
    movie.runtime > 0
      ? movie.runtime * 60
      : movie.mediaType === "tv"
        ? 45 * 60
        : 0;
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const resumeEpisode =
    resumeTarget && movie.mediaType === "tv"
      ? episodeLabel(resumeTarget.season, resumeTarget.episode)
      : null;
  const resumeInfo = showResumeInfo
    ? [resumeEpisode, `${Math.round(progress)}% watched`]
        .filter(Boolean)
        .join(" · ")
    : null;
  const releaseYear = movie.year ? movie.year.toString() : "";
  const isInProgress =
    progress > CONTINUE_WATCHING_MIN_PERCENT &&
    progress < CONTINUE_WATCHING_MAX_PERCENT;
  const isWatched = progress >= CONTINUE_WATCHING_MAX_PERCENT;
  const coverUri = movie.medium_cover_image;
  const openDetail = () => {
    onPress?.();
    router.push(`/media/${movie.mediaType}/${movie.tmdbId}`);
  };
  const playLocal = () => {
    if (!completeDownloadId) return;
    router.push({
      pathname: "/player/[type]/[id]",
      params: {
        type: movie.mediaType,
        id: movie.tmdbId,
        mode: "local",
        downloadId: completeDownloadId,
      },
    });
  };
  return {
    colors,
    openPickMenu,
    toggleBookmark,
    toggleLiked,
    isLiked,
    preferredQuality,
    isBookmarked,
    isResolving,
    setIsResolving,
    resolvingRef,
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
    playLocal,
  };
};

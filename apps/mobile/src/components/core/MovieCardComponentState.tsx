import * as Haptics from "expo-haptics";
import { View } from "react-native";
import type { MovieCardProps } from "@/components/core/movie-card-types";
import { useMovieCardComponentStatePart2 } from "@/components/core/use-movie-card-component-state-part-2";
import { Skeleton } from "@/components/ui/Skeleton";
import { toastUndoRedo } from "@/features/shared/store/toast-undo-redo";
import { useAppStore } from "@/features/shared/store/use-app-store";

export type {
  MovieCardProps,
  ResumeTarget,
} from "@/components/core/movie-card-types";

// The card is a fixed 2:3 poster. A height in pixels is passed where the
// skeleton sits inside a scrolling container, because `aspect-2/3` collapses
// to a thin strip there and the rows pile up at the top of the screen.
interface SkeletonCardProps {
  height?: number;
}

export const SkeletonCard = ({ height }: SkeletonCardProps) => {
  return (
    <View className="w-full" style={height ? { height } : undefined}>
      <Skeleton
        className={`w-full rounded-md ${height ? "" : "aspect-2/3"}`}
        style={height ? { height } : undefined}
      />
      {/* Same inner layout as the loaded card: bookmark, title lines,
          year + rating, and the two quick-action buttons at the bottom. */}
      <View
        pointerEvents="none"
        className="absolute top-2.5 right-2.5 size-9 rounded-md bg-foreground/10"
      />
      <View
        pointerEvents="none"
        className="absolute top-14 right-2.5 size-9 rounded-md bg-foreground/10"
      />
      <View
        pointerEvents="none"
        className="absolute inset-0 justify-end px-3 pb-3 gap-1.5"
      >
        {/* The loaded title box is 36 dp: two 18 dp lines. */}
        <View className="h-9 justify-center gap-1">
          <View className="h-[14px] w-4/5 rounded-md bg-foreground/10" />
          <View className="h-[14px] w-3/5 rounded-md bg-foreground/10" />
        </View>
        <View className="flex-row items-center justify-between">
          <View className="h-[18px] w-10 rounded-md bg-foreground/10" />
          {/* RatingBadge: 24 dp tall, rounded-xs, about 56 dp wide. */}
          <View className="h-6 w-14 rounded-xs bg-foreground/10" />
        </View>
        <View className="flex-row gap-2 mt-0.5">
          <View className="h-9 flex-1 rounded-md bg-foreground/10" />
          <View className="h-9 flex-[1.5] rounded-md bg-foreground/10" />
        </View>
      </View>
    </View>
  );
};

export const MovieCardComponentState = (props: MovieCardProps) => {
  const useMovieCardComponentStatePart2Result =
    useMovieCardComponentStatePart2(props);
  const { movie, resumeTarget, isCue } = useMovieCardComponentStatePart2Result;
  const { onRemove, colors, openPickMenu } =
    useMovieCardComponentStatePart2Result;
  const { toggleBookmark, isLiked, isBookmarked } =
    useMovieCardComponentStatePart2Result;
  const { isResolving, setCardWidth, showRuntime } =
    useMovieCardComponentStatePart2Result;
  const { newEpisode, hasTopLeftBadge, isOffline } =
    useMovieCardComponentStatePart2Result;
  const { isBusyDownloading, downloadProgress, progress } =
    useMovieCardComponentStatePart2Result;
  const { resumeInfo, releaseYear, isInProgress } =
    useMovieCardComponentStatePart2Result;
  const { isWatched, coverUri, openDetail } =
    useMovieCardComponentStatePart2Result;
  const { handleWatch, handleDownload, handleToggleLike } =
    useMovieCardComponentStatePart2Result;
  const handleToggleBookmark = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const saved = useAppStore
      .getState()
      .bookmarks.some((item) => item.id === movie.id);
    toggleBookmark(movie);
    toastUndoRedo({
      message: saved ? "Removed from your library." : "Added to your library.",
      kind: saved ? "info" : "success",
      undoneMessage: saved
        ? "Added to your library."
        : "Removed from your library.",
      undoneKind: saved ? "success" : "info",
      onUndo: () => toggleBookmark(movie),
      onRedo: () => toggleBookmark(movie),
    });
  };
  return {
    colors,
    coverUri,
    downloadProgress,
    handleDownload,
    handleToggleBookmark,
    handleToggleLike,
    handleWatch,
    hasTopLeftBadge,
    isBookmarked,
    isBusyDownloading,
    isCue,
    isInProgress,
    isLiked,
    isOffline,
    isResolving,
    isWatched,
    movie,
    newEpisode,
    onRemove,
    openDetail,
    openPickMenu,
    progress,
    releaseYear,
    resumeInfo,
    resumeTarget,
    setCardWidth,
    showRuntime,
  };
};

export const useMovieCardComponentState = MovieCardComponentState;

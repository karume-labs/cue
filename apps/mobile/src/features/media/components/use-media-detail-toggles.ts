import { toastUndoRedo } from "@/features/shared/store/toast-undo-redo";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { useDebounceCallback } from "@/lib/hooks/use-debounce-callback";
import type { Movie } from "@/types/movie";

export const useMediaDetailToggles = (movie: Movie | undefined) => {
  const toggleBookmark = useAppStore((state) => state.toggleBookmark);
  const toggleLiked = useAppStore((state) => state.toggleLiked);
  const handleToggleBookmark = useDebounceCallback(() => {
    if (!movie) return;
    const wasSaved = useAppStore
      .getState()
      .bookmarks.some((item) => item.id === movie.id);
    toggleBookmark(movie);
    toastUndoRedo({
      message: wasSaved
        ? "Removed from your library."
        : "Added to your library.",
      kind: wasSaved ? "info" : "success",
      undoneMessage: wasSaved
        ? "Added to your library."
        : "Removed from your library.",
      undoneKind: wasSaved ? "success" : "info",
      onUndo: () => toggleBookmark(movie),
      onRedo: () => toggleBookmark(movie),
    });
  }, 300);
  const handleToggleLiked = useDebounceCallback(() => {
    if (!movie) return;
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
  }, 300);
  return { handleToggleBookmark, handleToggleLiked };
};

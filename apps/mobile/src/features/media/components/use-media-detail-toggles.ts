import { toast } from "@/features/shared/store/toast-store";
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
    toast(
      wasSaved ? "Removed from your library." : "Added to your library.",
      wasSaved ? "info" : "success",
      { label: "Undo", onPress: () => toggleBookmark(movie) },
    );
  }, 300);
  const handleToggleLiked = useDebounceCallback(() => {
    if (!movie) return;
    const wasLiked = useAppStore
      .getState()
      .likedShows.some((item) => item.id === movie.id);
    toggleLiked(movie);
    toast(
      wasLiked ? "Removed from liked shows." : "Added to liked shows.",
      wasLiked ? "info" : "success",
      { label: "Undo", onPress: () => toggleLiked(movie) },
    );
  }, 300);
  return { handleToggleBookmark, handleToggleLiked };
};

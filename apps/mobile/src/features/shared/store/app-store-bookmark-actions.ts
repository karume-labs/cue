import type { AppStoreSet } from "@/features/shared/store/app-store-set";
import type { AppState } from "@/features/shared/store/types";
import type { Movie } from "@/types/movie";

export const createAppStoreBookmarkActions = (
  set: AppStoreSet,
): Pick<
  AppState,
  | "markRepoStarred"
  | "addReleaseReminder"
  | "removeReleaseReminder"
  | "toggleBookmark"
  | "toggleLiked"
> => ({
  markRepoStarred: () => set({ repoStarred: true }),

  addReleaseReminder: (movie) =>
    set((state) => ({
      releaseReminders: { ...state.releaseReminders, [movie.id]: movie },
    })),

  removeReleaseReminder: (movieId) =>
    set((state) => {
      const { [movieId]: _, ...rest } = state.releaseReminders;
      return { releaseReminders: rest };
    }),

  toggleBookmark: (movie: Movie) =>
    set((state) => {
      const isBookmarked = state.bookmarks.some((m) => m.id === movie.id);
      return {
        bookmarks: isBookmarked
          ? state.bookmarks.filter((m) => m.id !== movie.id)
          : [...state.bookmarks, movie],
      };
    }),

  toggleLiked: (movie: Movie) =>
    set((state) => {
      const isLiked = state.likedShows.some((m) => m.id === movie.id);
      return {
        likedShows: isLiked
          ? state.likedShows.filter((m) => m.id !== movie.id)
          : [movie, ...state.likedShows],
      };
    }),
});

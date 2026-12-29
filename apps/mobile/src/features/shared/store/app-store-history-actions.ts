import type { AppStoreSet } from "@/features/shared/store/app-store-set";
import type { AppState } from "@/features/shared/store/types";
import type { Movie } from "@/types/movie";

export const createAppStoreHistoryActions = (
  set: AppStoreSet,
): Pick<
  AppState,
  | "addSearchToHistory"
  | "clearSearchHistory"
  | "updateWatchHistory"
  | "hideFromContinueWatching"
  | "unhideFromContinueWatching"
  | "clearWatchHistory"
> => ({
  addSearchToHistory: (query: string) =>
    set((state) => {
      const clean = query.replace(/\s+/g, " ").trim();
      if (!clean) return state;
      const key = clean.toLowerCase();
      return {
        searchHistory: [
          clean,
          ...state.searchHistory.filter((item) => item.toLowerCase() !== key),
        ].slice(0, 12),
      };
    }),

  clearSearchHistory: () => set({ searchHistory: [] }),

  updateWatchHistory: (movieId: string, currentTime: number, movie?: Movie) =>
    set((state) => {
      // Tracking off: playback keeps its position for this session only and
      // nothing new is written to the saved history.
      if (state.settings.watchHistoryEnabled === false) return state;
      // Near-zero guard: ignore tiny seeking steps that would otherwise
      if (currentTime < 1) return state;
      // Playing a title again brings it back to Continue Watching even
      // when it was removed by hand before.
      const mediaId = movieId.replace(/:s(?:\d+|\?\?)e\d+$/, "");
      const hidden = state.hiddenContinueWatching ?? [];
      const nextHidden = hidden.includes(mediaId)
        ? hidden.filter((id) => id !== mediaId)
        : hidden;
      return {
        watchHistory: {
          ...state.watchHistory,
          [movieId]: {
            currentTime,
            movie: movie ?? state.watchHistory[movieId]?.movie,
            updatedAt: Date.now(),
          },
        },
        hiddenContinueWatching: nextHidden,
      };
    }),

  hideFromContinueWatching: (mediaId: string) =>
    set((state) => {
      const hidden = state.hiddenContinueWatching ?? [];
      return hidden.includes(mediaId)
        ? state
        : { hiddenContinueWatching: [...hidden, mediaId] };
    }),

  unhideFromContinueWatching: (mediaId: string) =>
    set((state) => {
      const hidden = state.hiddenContinueWatching ?? [];
      return hidden.includes(mediaId)
        ? { hiddenContinueWatching: hidden.filter((id) => id !== mediaId) }
        : state;
    }),

  clearWatchHistory: () =>
    set({ watchHistory: {}, hiddenContinueWatching: [] }),
});

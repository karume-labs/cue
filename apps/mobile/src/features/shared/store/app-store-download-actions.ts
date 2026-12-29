import type { AppStoreSet } from "@/features/shared/store/app-store-set";
import type { AppState, DownloadState } from "@/features/shared/store/types";

export const createAppStoreDownloadActions = (
  set: AppStoreSet,
): Pick<AppState, "updateDownloadState" | "removeDownload"> => ({
  updateDownloadState: (
    movieId: string,
    downloadState: Partial<DownloadState>,
  ) =>
    set((state) => ({
      downloads: {
        ...state.downloads,
        [movieId]: {
          ...state.downloads[movieId],
          ...downloadState,
        },
      },
    })),

  removeDownload: (movieId: string) =>
    set((state) => {
      const { [movieId]: _, ...rest } = state.downloads;
      return { downloads: rest };
    }),
});

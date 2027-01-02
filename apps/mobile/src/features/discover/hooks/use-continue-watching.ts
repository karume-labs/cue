import { useCallback, useMemo } from "react";
import { buildContinueWatching } from "@/features/discover/continue-watching";
import { useDiscoverMoviesQuery } from "@/features/discover/services/queries";
import { useSettings } from "@/features/settings/contexts/SettingsProvider";
import { selectCompletedDownloadsSignature } from "@/features/shared/store/selectors";
import { toastUndoRedo } from "@/features/shared/store/toast-undo-redo";
import { useAppStore } from "@/features/shared/store/use-app-store";

// Subscribes to the Continue Watching inputs and returns the latest in-progress
// items per title plus the remove action.
export const useContinueWatching = () => {
  const { isOfflineMode } = useSettings();
  const watchHistory = useAppStore((state) => state.watchHistory);
  const hiddenContinueWatching = useAppStore(
    (state) => state.hiddenContinueWatching ?? [],
  );
  const hideFromContinueWatching = useAppStore(
    (state) => state.hideFromContinueWatching,
  );
  const unhideFromContinueWatching = useAppStore(
    (state) => state.unhideFromContinueWatching,
  );
  const completedSignature = useAppStore(selectCompletedDownloadsSignature);
  const { data } = useDiscoverMoviesQuery(1);

  const { movies, resumeTargets } = useMemo(() => {
    void completedSignature;
    const { bookmarks, downloads } = useAppStore.getState();
    return buildContinueWatching({
      watchHistory,
      hiddenContinueWatching,
      fallbackMovies: [
        ...bookmarks,
        ...Object.values(downloads).map((download) => download.movie),
        ...(data?.data?.movies ?? []),
      ],
      downloads,
      isOfflineMode,
    });
    // completedSignature changes only when a download completes or is removed.
  }, [
    watchHistory,
    data,
    isOfflineMode,
    completedSignature,
    hiddenContinueWatching,
  ]);

  const remove = useCallback(
    (mediaId: string) => {
      hideFromContinueWatching(mediaId);
      toastUndoRedo({
        message: "Removed from Continue Watching.",
        kind: "info",
        undoneMessage: "Restored to Continue Watching.",
        undoneKind: "success",
        onUndo: () => unhideFromContinueWatching(mediaId),
        onRedo: () => hideFromContinueWatching(mediaId),
      });
    },
    [hideFromContinueWatching, unhideFromContinueWatching],
  );

  return { movies, resumeTargets, remove };
};

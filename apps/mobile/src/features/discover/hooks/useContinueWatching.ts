import { useCallback, useMemo } from "react";
import { useDiscoverMoviesQuery } from "@/features/discover/services/queries";
import { useSettings } from "@/features/settings/contexts/SettingsContext";
import { selectCompletedDownloadsSignature } from "@/features/shared/store/selectors";
import { toast } from "@/features/shared/store/toastStore";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { buildContinueWatching } from "../continueWatching";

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
      toast("Removed from Continue Watching", "info", {
        label: "Undo",
        onPress: () => unhideFromContinueWatching(mediaId),
      });
    },
    [hideFromContinueWatching, unhideFromContinueWatching],
  );

  return { movies, resumeTargets, remove };
};

export default useContinueWatching;

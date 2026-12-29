import { useMemo, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { selectCompletedDownloadsSignature } from "@/features/shared/store/selectors";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { getSubtitleCacheBytes } from "@/services/subtitles/auto-fetch";
import { getTmdbCacheBytes } from "@/services/tmdb/cache";
import { cueCacheBytes, cueCacheCount } from "@/services/tmdb/cue-cache";

export const calculateSizeMB = (runtime: number) => runtime * 15;

export const useStorageScreenState = () => {
  // The last block clears the phone's navigation bar.
  const insets = useSafeAreaInsets();
  const completedSignature = useAppStore(selectCompletedDownloadsSignature);
  const downloadedMovies = useMemo(() => {
    void completedSignature;
    return Object.values(useAppStore.getState().downloads)
      .filter((d) => d.state === "complete")
      .map((d) => d.movie);
  }, [completedSignature]);

  const movieSizes = useMemo(
    () =>
      downloadedMovies.map((m) => ({
        id: m.id,
        title: m.title,
        sizeMB: calculateSizeMB(m.runtime),
      })),
    [downloadedMovies],
  );

  const totalSizeMB = movieSizes.reduce((acc, curr) => acc + curr.sizeMB, 0);

  const [cacheBytes, setCacheBytes] = useState(() => getTmdbCacheBytes());
  const cacheMB = cacheBytes / (1024 * 1024);
  const [cueBytes, setCueBytes] = useState(() => cueCacheBytes());
  const cueCount = useState(() => cueCacheCount())[0];
  const [subtitleBytes, setSubtitleBytes] = useState(() =>
    getSubtitleCacheBytes(),
  );

  const refreshSizes = () => {
    setCacheBytes(getTmdbCacheBytes());
    setCueBytes(cueCacheBytes());
    setSubtitleBytes(getSubtitleCacheBytes());
  };
  return {
    cacheBytes,
    cacheMB,
    cueBytes,
    cueCount,
    insets,
    movieSizes,
    refreshSizes,
    subtitleBytes,
    totalSizeMB,
  };
};

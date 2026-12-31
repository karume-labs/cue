import { useCallback } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { useReelScreenStatePart3 } from "@/features/reels/components/use-use-reel-screen-state-part-3";
import type { ReelEntry } from "@/features/reels/types";
import { useReelPhotoViewer } from "@/features/reels/use-reel-photo-viewer";
import { watchFullTarget } from "@/features/reels/watch-full";
import { router } from "@/lib/navigation";

export const useReelScreenState = () => {
  const photoViewer = useReelPhotoViewer();
  const useReelScreenStatePart3Result = useReelScreenStatePart3();
  const { likedOnly, sharedData, height } = useReelScreenStatePart3Result;
  const { insets, isFocused, pages } = useReelScreenStatePart3Result;
  const { initialIndex, index, setIndex } = useReelScreenStatePart3Result;
  const { paused, setPaused, sharedAdded } = useReelScreenStatePart3Result;
  const { handleAddShared, trackHash, stopAll } = useReelScreenStatePart3Result;
  const { toggleLike } = useReelScreenStatePart3Result;
  const openPlayer = useCallback((entry: ReelEntry) => {
    if (entry.path) {
      router.push({
        pathname: "/player/[type]/[id]",
        params: {
          type: entry.mediaType ?? "movie",
          id: String(entry.tmdbId ?? 0),
          mode: "url",
          url: encodeURIComponent(`file://${entry.path}`),
          name: encodeURIComponent(entry.title),
          fromReel: "1",
        },
      });
      return;
    }
    if (entry.mode && entry.tmdbId != null) {
      router.push({
        pathname: "/player/[type]/[id]",
        params: {
          type: entry.mediaType ?? "movie",
          id: String(entry.tmdbId),
          mode: entry.mode,
          magnet: entry.magnet ? encodeURIComponent(entry.magnet) : undefined,
          hash: entry.hash,
          downloadId: entry.downloadId,
          fileIndex:
            entry.fileIndex != null ? String(entry.fileIndex) : undefined,
          season: entry.season != null ? String(entry.season) : undefined,
          episode: entry.episode != null ? String(entry.episode) : undefined,
          startAt: String(Math.floor(entry.start)),
          fromReel: "1",
        },
      });
      return;
    }
    if (entry.tmdbId != null) {
      router.push(`/media/${entry.mediaType ?? "movie"}/${entry.tmdbId}`);
    }
  }, []);

  // The end-of-moment button opens the whole title, not the moment timeframe.
  const openWatchFull = useCallback((entry: ReelEntry) => {
    const target = watchFullTarget(entry);
    if (!target) return;
    if (target.kind === "player") {
      router.push({
        pathname: "/player/[type]/[id]",
        params: {
          ...target.params,
          type: target.mediaType,
          id: String(target.tmdbId),
          fromReel: "1",
        },
      });
      return;
    }
    router.push({
      pathname: "/media/[type]/[id]",
      params: {
        ...target.params,
        type: target.mediaType,
        id: String(target.tmdbId),
      },
    });
  }, []);

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.y / height);
    if (next !== index) {
      setIndex(next);
      setPaused(false);
      const entry = pages[next];
      if (entry) trackHash(entry);
    }
  };

  const current = pages[index];
  return {
    current,
    handleAddShared,
    handleScrollEnd,
    height,
    index,
    initialIndex,
    insets,
    isFocused,
    likedOnly,
    openPeep: photoViewer.openPeep,
    openPlayer,
    openWatchFull,
    pages,
    photoViewer: photoViewer.viewer,
    closePeep: photoViewer.closePeep,
    paused,
    setPaused,
    sharedAdded,
    sharedData,
    stopAll,
    toggleLike,
  };
};

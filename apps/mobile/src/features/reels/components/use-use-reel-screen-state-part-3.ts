import { useCallback, useEffect, useRef, useState } from "react";
import { useReelScreenStatePart2 } from "@/features/reels/components/use-use-reel-screen-state-part-2";
import type { ReelEntry } from "@/features/reels/types";
import { stopReelStream } from "@/features/reels/use-reel-source";
import { toast } from "@/features/shared/store/toast-store";
import { useMomentsStore } from "@/stores/moments-store";

export const useReelScreenStatePart3 = () => {
  const useReelScreenStatePart2Result = useReelScreenStatePart2();
  const { likedOnly, startId, sharedData } = useReelScreenStatePart2Result;
  const { height, insets, isFocused } = useReelScreenStatePart2Result;
  const { setMomentLiked, addMoment, entries } = useReelScreenStatePart2Result;
  const { pages } = useReelScreenStatePart2Result;
  const incrementRewatch = useMomentsStore((store) => store.incrementRewatch);
  const initialIndex = Math.max(
    0,
    entries.findIndex((entry) => entry.id === startId),
  );
  const [index, setIndex] = useState(initialIndex);
  const [paused, setPaused] = useState(false);
  const [sharedAdded, setSharedAdded] = useState(false);

  const handleAddShared = useCallback(() => {
    if (!sharedData || sharedAdded) return;
    addMoment({
      mediaId: `${sharedData.mediaType ?? "movie"}:${sharedData.tmdbId ?? 0}`,
      mediaType: sharedData.mediaType,
      tmdbId: sharedData.tmdbId,
      title: sharedData.title,
      season: sharedData.season,
      episode: sharedData.episode,
      startSeconds: sharedData.start,
      endSeconds: sharedData.end,
      path: "",
      exported: false,
      kind: "video",
      note: sharedData.note,
      mode: sharedData.mode,
      magnet: sharedData.magnet,
      hash: sharedData.hash,
      downloadId: sharedData.downloadId,
      fileIndex: sharedData.fileIndex,
      origin: "shared",
    });
    setSharedAdded(true);
    toast("Added to your moments.", "success");
  }, [addMoment, sharedAdded, sharedData]);
  const startedHashes = useRef(new Set<string>());

  const trackHash = useCallback((entry: ReelEntry) => {
    // Only a moment that plays from its own source starts a stream; a cut
    // file needs none.
    if (!entry.path && entry.mode === "stream" && entry.hash) {
      startedHashes.current.add(entry.hash);
    }
  }, []);

  // Remember every stream this reel could open, so leaving it stops them all.
  // A stop for a stream that never started does nothing.
  useEffect(() => {
    for (const entry of entries) trackHash(entry);
  }, [entries, trackHash]);

  // Leaving the reel stops every stream it opened.
  const stopAll = useCallback(() => {
    for (const hash of startedHashes.current) {
      stopReelStream({ mode: "stream", hash });
    }
    startedHashes.current.clear();
  }, []);

  // A back gesture must free the torrent too, not only the button.
  useEffect(() => stopAll, [stopAll]);

  const toggleLike = useCallback(
    (entry: ReelEntry) => {
      setMomentLiked(entry.id, !entry.liked);
    },
    [setMomentLiked],
  );
  const markRewatch = useCallback(
    (entry: ReelEntry) => {
      if (entry.id === "shared-moment") return;
      incrementRewatch(entry.id);
    },
    [incrementRewatch],
  );
  return {
    likedOnly,
    sharedData,
    height,
    insets,
    isFocused,
    pages,
    initialIndex,
    index,
    setIndex,
    paused,
    setPaused,
    sharedAdded,
    handleAddShared,
    trackHash,
    stopAll,
    toggleLike,
    markRewatch,
  };
};

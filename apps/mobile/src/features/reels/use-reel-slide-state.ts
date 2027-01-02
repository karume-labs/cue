import { useCallback } from "react";
import { Animated } from "react-native";
import { toggleReelPlayback } from "@/features/reels/reel-playback";
import type { ReelSlideProps } from "@/features/reels/types";
import { useReelSeek } from "@/features/reels/use-reel-seek";
import { useShowPoster } from "@/features/reels/use-show-poster";
import { useReelSlideStatePart } from "@/features/reels/use-use-reel-slide-state-part";

export type { ReelSlideProps } from "@/features/reels/types";

export const useReelSlideState = (props: ReelSlideProps) => {
  const {
    entry,
    height,
    active,
    paused,
    onTogglePaused,
    onLike,
    onRewatch,
    onOpenCollections,
    onOpenPlayer,
    onPeep,
    onWatchFull,
  } = props;
  const useReelSlideStatePartResult = useReelSlideStatePart(props);
  const { bottomOffset, videoRef, isPhoto } = useReelSlideStatePartResult;
  const { photoUri, photoUris, photoIndex, photoWidth, photoDotsTop } =
    useReelSlideStatePartResult;
  const { handlePhotoScrollEnd } = useReelSlideStatePartResult;
  const { uri, error } = useReelSlideStatePartResult;
  const { loading, position, setPosition, duration } =
    useReelSlideStatePartResult;
  const { setDuration, saving, saved } = useReelSlideStatePartResult;
  const { ended, setEnded, heartAnim } = useReelSlideStatePartResult;
  const { lastTapAt, handleSave, handleShare } = useReelSlideStatePartResult;
  const { rangeStart, rangeEnd, total } = useReelSlideStatePartResult;
  const { elapsed, fullLabel } = useReelSlideStatePartResult;
  const seek = useReelSeek({
    videoRef,
    position,
    duration,
    rangeStart,
    rangeEnd,
    setPosition,
    setEnded,
  });
  const showPoster = useShowPoster(entry);
  const showHeart = useCallback(() => {
    heartAnim.setValue(0);
    Animated.sequence([
      Animated.timing(heartAnim, {
        toValue: 1,
        duration: 140,
        useNativeDriver: true,
      }),
      Animated.delay(260),
      Animated.timing(heartAnim, {
        toValue: 0,
        duration: 260,
        useNativeDriver: true,
      }),
    ]).start();
  }, [heartAnim]);

  // A tap anywhere on the page plays or pauses. At the end it plays the moment
  // again from the start and counts one rewatch.
  const handleTogglePlay = () =>
    toggleReelPlayback({
      ended,
      entry,
      isPhoto,
      onRewatch,
      onTogglePaused,
      paused,
      rangeStart,
      setEnded,
      setPosition,
      videoRef,
    });

  // Photos keep the double-tap like; video pages use the player gesture layer.
  const handlePress = () => {
    if (ended) {
      handleTogglePlay();
      return;
    }
    const now = Date.now();
    if (now - lastTapAt.current < 260) {
      lastTapAt.current = 0;
      if (!entry.liked) onLike(entry);
      showHeart();
      return;
    }
    if (isPhoto) return;
    lastTapAt.current = now;
    setTimeout(() => {
      if (lastTapAt.current === now) onTogglePaused();
    }, 260);
  };
  return {
    active,
    bottomOffset,
    duration,
    elapsed,
    ended,
    entry,
    error,
    fullLabel,
    handlePress,
    handleTogglePlay,
    handleSave,
    handleShare,
    heartAnim,
    height,
    isPhoto,
    loading,
    onLike,
    onOpenCollections,
    onOpenPlayer,
    onRewatch,
    onPeep,
    onWatchFull,
    paused,
    photoDotsTop,
    photoIndex,
    photoUri,
    photoUris,
    photoWidth,
    handlePhotoScrollEnd,
    rangeEnd,
    rangeStart,
    saved,
    saving,
    seek,
    setDuration,
    setEnded,
    setPosition,
    showPoster,
    total,
    uri,
    videoRef,
  };
};

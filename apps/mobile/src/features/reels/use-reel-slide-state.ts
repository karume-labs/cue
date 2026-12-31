import { useCallback } from "react";
import { Animated } from "react-native";
import type { ReelSlideProps } from "@/features/reels/types";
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
  const { loading, setPosition, duration } = useReelSlideStatePartResult;
  const { setDuration, saving, saved } = useReelSlideStatePartResult;
  const { ended, setEnded, heartAnim } = useReelSlideStatePartResult;
  const { lastTapAt, handleSave, handleShare } = useReelSlideStatePartResult;
  const { rangeStart, rangeEnd, total } = useReelSlideStatePartResult;
  const { elapsed, fullLabel } = useReelSlideStatePartResult;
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

  // A double tap likes; a single tap waits out the double-tap window and then
  // plays or pauses. At the end, a tap plays the moment again from its start.
  const handlePress = () => {
    if (ended) {
      lastTapAt.current = 0;
      setEnded(false);
      setPosition(rangeStart);
      videoRef.current?.seek(rangeStart);
      if (paused) onTogglePaused();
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
    handleSave,
    handleShare,
    heartAnim,
    height,
    isPhoto,
    loading,
    onLike,
    onOpenPlayer,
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
    setDuration,
    setEnded,
    setPosition,
    total,
    uri,
    videoRef,
  };
};

import type { RefObject } from "react";
import { useCallback, useMemo, useRef } from "react";
import type { VideoRef } from "react-native-video";
import { useSeekGestures } from "@/features/player/hooks/use-seek-gestures";

// A moment is often only a few seconds long, so the seek steps are smaller
// than the player's 10 second tap and 5 second hold step.
const REEL_DOUBLE_TAP_STEP = 3;
const REEL_HOLD_STEP = 1;

interface UseReelSeekArgs {
  videoRef: RefObject<VideoRef | null>;
  position: number;
  duration: number;
  rangeStart: number;
  rangeEnd?: number;
  setPosition: (time: number) => void;
  setEnded: (ended: boolean) => void;
}

export const useReelSeek = ({
  videoRef,
  position,
  duration,
  rangeStart,
  rangeEnd,
  setPosition,
  setEnded,
}: UseReelSeekArgs) => {
  const positionRef = useRef(position);
  positionRef.current = position;
  const onSeek = useCallback(() => setEnded(false), [setEnded]);
  const state = useMemo(
    () => ({
      videoRef,
      currentTimeRef: positionRef,
      setCurrentTime: setPosition,
    }),
    [videoRef, setPosition],
  );
  return useSeekGestures({
    duration,
    currentTime: position,
    isCasting: false,
    castClient: null,
    state,
    minTime: rangeStart,
    maxTime: rangeEnd,
    doubleTapStep: REEL_DOUBLE_TAP_STEP,
    holdStep: REEL_HOLD_STEP,
    onSeek,
  });
};

import { useCallback, useEffect } from "react";
import { Animated } from "react-native";
import type {
  SeekDirection,
  SeekGesturesOptions,
} from "@/features/player/hooks/seek-gesture-values";
import { useSeekGesturesPart } from "@/features/player/hooks/use-use-seek-gestures-part";

export {
  DOUBLE_TAP_CHAIN_MS,
  DOUBLE_TAP_STEP,
  TAP_READOUT_MS,
} from "@/features/player/hooks/seek-gesture-values";
export type { SeekDirection, SeekGesturesOptions };

// 5s step applied immediately on hold and every 200ms while holding, so the
// badge ticks up in YouTube-style 5s jumps (the double-tap quick seek is ±10s).
const HOLD_SEEK_STEP = 5;
const HOLD_SEEK_INTERVAL_MS = 200;
// The readout stays up after the finger or the double tap stops, so the
// amount seeked can be read before it fades.
const HOLD_READOUT_MS = 4000;

// 10s double-tap seeks and hold-to-seek fast-forwards/rewinds, plus the
// YouTube-style badge that shows the live seek delta. The badge stays for a
// few seconds after the gesture, its outline empties as it counts down, and
// rapid double taps add to each other.
export const useSeekGestures = (options: SeekGesturesOptions) => {
  const useSeekGesturesPartResult = useSeekGesturesPart(options);
  const { currentTimeRef, pillVisible, seekDelta } = useSeekGesturesPartResult;
  const { setSeekDelta, seekDirection, setSeekDirection } =
    useSeekGesturesPartResult;
  const { seekTarget, setSeekTarget, longPressIntervalRef } =
    useSeekGesturesPartResult;
  const { hideTimerRef, holdingRef, tapChainRef } = useSeekGesturesPartResult;
  const { seekPillAnim, seekPillProgress, durationRef } =
    useSeekGesturesPartResult;
  const { minTimeRef, maxTimeRef } = useSeekGesturesPartResult;
  const { applySeek, holdPill, seekByDoubleTap } = useSeekGesturesPartResult;
  const holdStep = options.holdStep ?? HOLD_SEEK_STEP;
  const { seekForward } = useSeekGesturesPartResult;
  const seekBackward = useCallback(() => {
    seekByDoubleTap("backward");
  }, [seekByDoubleTap]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  const handleLongPressStart = useCallback(
    (direction: SeekDirection) => {
      if (longPressIntervalRef.current) {
        clearInterval(longPressIntervalRef.current);
      }
      holdingRef.current = true;
      tapChainRef.current = { at: 0, delta: 0, direction };
      setSeekDirection(direction);
      setSeekDelta(0);
      const step = direction === "forward" ? holdStep : -holdStep;
      let seekTime = currentTimeRef.current;
      let total = 0;
      setSeekTarget(seekTime);
      const tick = () => {
        const limit =
          maxTimeRef.current > 0 ? maxTimeRef.current : durationRef.current;
        const next = Math.min(
          Math.max(seekTime + step, minTimeRef.current),
          limit > 0 ? limit : seekTime + step,
        );
        total += next - seekTime;
        seekTime = next;
        applySeek(seekTime);
        setSeekDelta(Math.round(total));
        setSeekTarget(seekTime);
        // Keep the badge up and its outline full while the finger stays down.
        holdPill(HOLD_READOUT_MS, false);
      };
      // Apply the first step immediately for instant feedback.
      tick();
      longPressIntervalRef.current = setInterval(tick, HOLD_SEEK_INTERVAL_MS);
    },
    [applySeek, currentTimeRef, holdPill, holdStep, minTimeRef, maxTimeRef],
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  const handleLongPressEnd = useCallback(() => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    if (longPressIntervalRef.current) {
      clearInterval(longPressIntervalRef.current);
      longPressIntervalRef.current = undefined;
    }
    // Keep the readout for a moment after the finger lifts, so the amount
    // seeked is readable instead of vanishing at once. Its outline counts
    // down over that time.
    holdPill(HOLD_READOUT_MS, true);
  }, [holdPill]);

  // Animate the pill in and out.
  useEffect(() => {
    Animated.timing(seekPillAnim, {
      toValue: pillVisible ? 1 : 0,
      duration: 150,
      useNativeDriver: true,
    }).start();
  }, [pillVisible, seekPillAnim]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  useEffect(
    () => () => {
      holdingRef.current = false;
      if (longPressIntervalRef.current) {
        clearInterval(longPressIntervalRef.current);
      }
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      seekPillProgress.stopAnimation();
    },
    [seekPillProgress],
  );
  return {
    seekPillAnim,
    seekPillProgress,
    seekDelta,
    seekDirection,
    seekTarget,
    seekForward,
    seekBackward,
    handleLongPressStart,
    handleLongPressEnd,
  };
};

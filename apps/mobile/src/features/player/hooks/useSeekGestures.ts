import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing } from "react-native";
import type { RemoteMediaClient } from "react-native-google-cast";
import { castSeek } from "@/services/CastService";
import type { PlaybackState } from "./usePlaybackState";

interface SeekGesturesOptions {
  duration: number;
  currentTime: number;
  isCasting: boolean;
  castClient: RemoteMediaClient | null;
  state: PlaybackState;
}

// 5s step applied immediately on hold and every 200ms while holding, so the
// badge ticks up in YouTube-style 5s jumps (the double-tap quick seek is ±10s).
const HOLD_SEEK_STEP = 5;
const HOLD_SEEK_INTERVAL_MS = 200;
// The readout stays up after the finger or the double tap stops, so the
// amount seeked can be read before it fades.
const HOLD_READOUT_MS = 4000;
const TAP_READOUT_MS = 3000;
// Two double taps this close to each other in the same direction add up.
const DOUBLE_TAP_CHAIN_MS = TAP_READOUT_MS;
const DOUBLE_TAP_STEP = 10;

export type SeekDirection = "forward" | "backward";

// 10s double-tap seeks and hold-to-seek fast-forwards/rewinds, plus the
// YouTube-style badge that shows the live seek delta. The badge stays for a
// few seconds after the gesture, its outline empties as it counts down, and
// rapid double taps add to each other.
export const useSeekGestures = (options: SeekGesturesOptions) => {
  const { duration, isCasting, castClient, state } = options;
  const { videoRef, currentTimeRef, setCurrentTime } = state;

  const [pillVisible, setPillVisible] = useState(false);
  const [seekDelta, setSeekDelta] = useState(0);
  const [seekDirection, setSeekDirection] = useState<SeekDirection>("forward");
  const [seekTarget, setSeekTarget] = useState<number | null>(null);
  const longPressIntervalRef = useRef<
    ReturnType<typeof setInterval> | undefined
  >(undefined);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const holdingRef = useRef(false);
  const tapChainRef = useRef<{
    at: number;
    delta: number;
    direction: SeekDirection;
  }>({ at: 0, delta: 0, direction: "forward" });
  const seekPillAnim = useRef(new Animated.Value(0)).current;
  const seekPillProgress = useRef(new Animated.Value(1)).current;
  // Kept in a ref so the timer callbacks always see the newest duration.
  const durationRef = useRef(duration);
  durationRef.current = duration;

  const applySeek = useCallback(
    (time: number) => {
      if (isCasting && castClient) {
        castSeek(castClient, time);
      } else {
        videoRef.current?.seek(time);
      }
      currentTimeRef.current = time;
      setCurrentTime(time);
    },
    [isCasting, castClient, videoRef, currentTimeRef, setCurrentTime],
  );

  const startCountdown = useCallback(
    (holdMs: number) => {
      seekPillProgress.stopAnimation();
      seekPillProgress.setValue(1);
      Animated.timing(seekPillProgress, {
        toValue: 0,
        duration: holdMs,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: false,
      }).start();
    },
    [seekPillProgress],
  );

  const holdPill = useCallback(
    (holdMs: number, countdown: boolean) => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      setPillVisible(true);
      if (countdown) {
        startCountdown(holdMs);
      } else {
        seekPillProgress.stopAnimation();
        seekPillProgress.setValue(1);
      }
      hideTimerRef.current = setTimeout(() => {
        hideTimerRef.current = undefined;
        setPillVisible(false);
        setSeekTarget(null);
        tapChainRef.current = { at: 0, delta: 0, direction: "forward" };
      }, holdMs);
    },
    [seekPillProgress, startCountdown],
  );

  const seekByDoubleTap = useCallback(
    (direction: SeekDirection) => {
      const base = currentTimeRef.current;
      const limit = durationRef.current > 0 ? durationRef.current : base;
      const target = Math.min(
        Math.max(
          base + (direction === "forward" ? DOUBLE_TAP_STEP : -DOUBLE_TAP_STEP),
          0,
        ),
        limit,
      );
      applySeek(target);
      const now = Date.now();
      const chain = tapChainRef.current;
      const chained =
        now - chain.at < DOUBLE_TAP_CHAIN_MS && chain.direction === direction;
      const delta = chained ? chain.delta + DOUBLE_TAP_STEP : DOUBLE_TAP_STEP;
      tapChainRef.current = { at: now, delta, direction };
      setSeekDirection(direction);
      setSeekDelta(delta);
      setSeekTarget(target);
      holdPill(TAP_READOUT_MS, true);
    },
    [applySeek, currentTimeRef, holdPill],
  );

  const seekForward = useCallback(() => {
    seekByDoubleTap("forward");
  }, [seekByDoubleTap]);

  const seekBackward = useCallback(() => {
    seekByDoubleTap("backward");
  }, [seekByDoubleTap]);

  const handleLongPressStart = useCallback(
    (direction: SeekDirection) => {
      if (longPressIntervalRef.current) {
        clearInterval(longPressIntervalRef.current);
      }
      holdingRef.current = true;
      tapChainRef.current = { at: 0, delta: 0, direction };
      setSeekDirection(direction);
      setSeekDelta(0);
      const step = direction === "forward" ? HOLD_SEEK_STEP : -HOLD_SEEK_STEP;
      let seekTime = currentTimeRef.current;
      let total = 0;
      setSeekTarget(seekTime);
      const tick = () => {
        seekTime = Math.min(
          Math.max(seekTime + step, 0),
          durationRef.current > 0 ? durationRef.current : seekTime + step,
        );
        applySeek(seekTime);
        total += step;
        setSeekDelta(total);
        setSeekTarget(seekTime);
        // Keep the badge up and its outline full while the finger stays down.
        holdPill(HOLD_READOUT_MS, false);
      };
      // Apply the first step immediately for instant feedback.
      tick();
      longPressIntervalRef.current = setInterval(tick, HOLD_SEEK_INTERVAL_MS);
    },
    [applySeek, currentTimeRef, holdPill],
  );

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

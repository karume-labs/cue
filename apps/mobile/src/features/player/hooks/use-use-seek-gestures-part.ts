import { useCallback, useRef, useState } from "react";
import { Animated, Easing } from "react-native";
import {
  DOUBLE_TAP_CHAIN_MS,
  DOUBLE_TAP_STEP,
  type SeekDirection,
  type SeekGesturesOptions,
  TAP_READOUT_MS,
} from "@/features/player/hooks/seek-gesture-values";
import { castSeek } from "@/services/cast-service";

export const useSeekGesturesPart = (options: SeekGesturesOptions) => {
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
  return {
    currentTimeRef,
    pillVisible,
    seekDelta,
    setSeekDelta,
    seekDirection,
    setSeekDirection,
    seekTarget,
    setSeekTarget,
    longPressIntervalRef,
    hideTimerRef,
    holdingRef,
    tapChainRef,
    seekPillAnim,
    seekPillProgress,
    durationRef,
    applySeek,
    holdPill,
    seekByDoubleTap,
    seekForward,
  };
};

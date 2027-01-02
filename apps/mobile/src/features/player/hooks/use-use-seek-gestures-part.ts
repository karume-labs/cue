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
  const {
    duration,
    isCasting,
    castClient,
    state,
    minTime,
    maxTime,
    doubleTapStep,
    onSeek,
  } = options;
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
  // Kept in refs so the timer callbacks always see the newest range.
  const durationRef = useRef(duration);
  durationRef.current = duration;
  const minTimeRef = useRef(minTime ?? 0);
  minTimeRef.current = minTime ?? 0;
  const maxTimeRef = useRef(maxTime ?? duration);
  maxTimeRef.current = maxTime ?? duration;
  const doubleTapStepRef = useRef(doubleTapStep ?? DOUBLE_TAP_STEP);
  doubleTapStepRef.current = doubleTapStep ?? DOUBLE_TAP_STEP;
  const applySeek = useCallback(
    (time: number) => {
      if (isCasting && castClient) {
        castSeek(castClient, time);
      } else {
        videoRef.current?.seek(time);
      }
      currentTimeRef.current = time;
      setCurrentTime(time);
      onSeek?.(time);
    },
    [isCasting, castClient, videoRef, currentTimeRef, setCurrentTime, onSeek],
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
      const step = doubleTapStepRef.current;
      const limit =
        maxTimeRef.current > 0 ? maxTimeRef.current : durationRef.current;
      const target = Math.min(
        Math.max(
          base + (direction === "forward" ? step : -step),
          minTimeRef.current,
        ),
        limit > 0 ? limit : base,
      );
      applySeek(target);
      const now = Date.now();
      const chain = tapChainRef.current;
      const chained =
        now - chain.at < DOUBLE_TAP_CHAIN_MS && chain.direction === direction;
      const delta = chained ? chain.delta + step : step;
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
    minTimeRef,
    maxTimeRef,
    applySeek,
    holdPill,
    seekByDoubleTap,
    seekForward,
  };
};

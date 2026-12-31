import { Animated } from "react-native";
import {
  clampNumber,
  clampTime,
  type FinishPullArgs,
  type PreciseSeekMode,
  shouldOpenPrecise,
} from "@/features/player/lib/precise-seek-math";

export interface PreciseSeekArgs {
  duration: number;
  currentTime: number;
  isPlaying: boolean;
  ended: boolean;
  shift: Animated.Value;
  stripHeight: number;
  onSeek: (time: number) => void;
  onPlayPause: () => void;
  onReplay: () => void;
  onControlsInteract: () => void;
}

export interface PreciseSeekLatest extends PreciseSeekArgs {
  reduceMotion: boolean;
}

interface ControllerDeps {
  latest: { current: PreciseSeekLatest };
  modeRef: { current: PreciseSeekMode };
  selectedRef: { current: number };
  lastPreviewRef: { current: number };
  setMode: (mode: PreciseSeekMode) => void;
  setSelectedTime: (time: number) => void;
}

// Open, close and pull actions for the filmstrip, kept outside React so the
// gesture callback always reads the newest player state.
export const createPreciseSeekController = ({
  latest,
  modeRef,
  selectedRef,
  lastPreviewRef,
  setMode,
  setSelectedTime,
}: ControllerDeps) => {
  const mountedRef = { current: true };
  const setModeNow = (next: PreciseSeekMode) => {
    modeRef.current = next;
    setMode(next);
  };

  const animateShift = (toValue: number, onDone?: () => void) => {
    const value = latest.current.shift;
    value.stopAnimation();
    if (latest.current.reduceMotion) {
      value.setValue(toValue);
      onDone?.();
      return;
    }
    Animated.spring(value, {
      toValue,
      useNativeDriver: true,
      damping: 22,
      stiffness: 210,
      mass: 0.8,
    }).start(({ finished }) => {
      if (finished && mountedRef.current) onDone?.();
    });
  };

  const select = (time: number) => {
    const next = clampTime(time, latest.current.duration);
    selectedRef.current = next;
    setSelectedTime(next);
    return next;
  };

  const snapClosed = () => {
    setModeNow("closing");
    animateShift(0, () => setModeNow("closed"));
  };

  const openAt = (time: number) => {
    const next = select(time);
    const current = latest.current;
    setModeNow("open");
    current.onControlsInteract();
    if (current.isPlaying) current.onPlayPause();
    current.onSeek(next);
    lastPreviewRef.current = Date.now();
    animateShift(-current.stripHeight);
  };

  const openManual = () => {
    if (modeRef.current === "closed") openAt(latest.current.currentTime);
  };

  const beginPull = (time: number) => {
    if (modeRef.current !== "closed") return;
    select(time);
    setModeNow("pulling");
    latest.current.onControlsInteract();
  };

  const updatePull = (pullPx: number) => {
    if (modeRef.current !== "pulling") return;
    const { shift, stripHeight, onControlsInteract } = latest.current;
    onControlsInteract();
    shift.setValue(-clampNumber(pullPx, 0, stripHeight));
  };

  const cancelPull = () => {
    if (modeRef.current === "pulling") snapClosed();
  };

  const finishPull = ({
    pullPx,
    velocityY,
    time,
  }: FinishPullArgs): "open" | "closed" => {
    if (shouldOpenPrecise(pullPx, velocityY, latest.current.stripHeight)) {
      openAt(time);
      return "open";
    }
    snapClosed();
    return "closed";
  };

  return {
    mountedRef,
    animateShift,
    select,
    snapClosed,
    openManual,
    beginPull,
    updatePull,
    cancelPull,
    finishPull,
  };
};

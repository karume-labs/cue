import { useEffect, useRef } from "react";
import type { Animated } from "react-native";
import { BackHandler } from "react-native";
import type { PreciseSeekMode } from "@/features/player/lib/precise-seek-math";

interface UsePreciseSeekLifecycleArgs {
  mode: PreciseSeekMode;
  stripHeight: number;
  shift: Animated.Value;
  modeRef: React.RefObject<PreciseSeekMode>;
  animateShift: (toValue: number, onDone?: () => void) => void;
  close: () => void;
  mountedRef: { current: boolean };
}

// Side effects for the filmstrip: refit on rotation, close on back, and
// return the shared shift to zero when the player unmounts.
export const usePreciseSeekLifecycle = ({
  mode,
  stripHeight,
  shift,
  modeRef,
  animateShift,
  close,
  mountedRef,
}: UsePreciseSeekLifecycleArgs) => {
  const animateRef = useRef(animateShift);
  animateRef.current = animateShift;
  const shiftRef = useRef(shift);
  shiftRef.current = shift;
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    if (modeRef.current === "open") animateRef.current(-stripHeight);
    else if (modeRef.current === "pulling") {
      shiftRef.current.setValue(-stripHeight);
    }
  }, [stripHeight, modeRef]);

  useEffect(() => {
    if (mode !== "open" && mode !== "pulling") return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        closeRef.current();
        return true;
      },
    );
    return () => subscription.remove();
  }, [mode]);

  useEffect(
    () => () => {
      mountedRef.current = false;
      shiftRef.current.stopAnimation();
      shiftRef.current.setValue(0);
    },
    [mountedRef],
  );
};

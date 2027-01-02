import { usePanGesture } from "react-native-gesture-handler";
import type { GestureLayerProps } from "@/features/player/components/gesture-layer-helpers";
import {
  clamp,
  maxPercentFor,
  TOP_PULL_GUARD,
} from "@/features/player/components/gesture-layer-helpers";
import { useGestureLayerStatePart } from "@/features/player/components/use-use-gesture-layer-state-part";
import { usePlayerBoostStore } from "@/features/player/lib/player-boost";

export const useGestureLayerStatePart2PartPart = (props: GestureLayerProps) => {
  const {
    onSingleTap,
    onCenterTap,
    onDoubleTapLeft,
    onDoubleTapRight,
    onControlsInteract,
    onLongPressStart,
    onLongPressEnd,
    onSwipeStart,
    onSwipeUpdate,
    onSwipeEnd,
    onPinch,
    onBrightnessBlocked,
    disableSwipe,
  } = props;
  const state = useGestureLayerStatePart();
  const { width, insets, dragBaseRef, dragTravelRef, travelToDelta } = state;
  const { brightnessGrantedRef, activeSideRef, pinchActiveRef } = state;
  const { longPressActiveRef, applyNative } = state;

  const pan = usePanGesture({
    enabled: !disableSwipe,
    minDistance: 8,
    onActivate: (e) => {
      dragTravelRef.current = 0;
      if (pinchActiveRef.current) {
        activeSideRef.current = null;
        return;
      }
      if (e.y <= insets.top + TOP_PULL_GUARD) {
        activeSideRef.current = null;
        return;
      }
      onControlsInteract();
      const side = e.x < width / 2 ? "brightness" : "volume";
      if (side === "brightness" && !brightnessGrantedRef.current) {
        activeSideRef.current = null;
        onBrightnessBlocked?.();
        return;
      }
      activeSideRef.current = side;
      const levels = usePlayerBoostStore.getState();
      dragBaseRef.current =
        side === "brightness" ? levels.brightnessPercent : levels.volumePercent;
      onSwipeStart(side, dragBaseRef.current);
    },
    onUpdate: (e) => {
      const side = activeSideRef.current;
      if (!side) return;
      if (pinchActiveRef.current) {
        activeSideRef.current = null;
        onSwipeEnd();
        return;
      }
      onControlsInteract();
      dragTravelRef.current = e.translationY;
      const percent = clamp(
        dragBaseRef.current + travelToDelta(e.translationY),
        0,
        maxPercentFor(side),
      );
      applyNative(side, percent);
      onSwipeUpdate(percent);
    },
    onFinalize: () => {
      if (!activeSideRef.current) return;
      activeSideRef.current = null;
      onSwipeEnd();
    },
    runOnJS: true,
  });

  return {
    onSingleTap,
    onCenterTap,
    onDoubleTapLeft,
    onDoubleTapRight,
    onControlsInteract,
    onLongPressStart,
    onLongPressEnd,
    onPinch,
    width,
    pinchActiveRef,
    longPressActiveRef,
    pan,
  };
};

import * as Brightness from "expo-brightness";
import { Gesture } from "react-native-gesture-handler";
import { VolumeManager } from "react-native-volume-manager";
import type { GestureLayerProps } from "@/features/player/components/gesture-layer-helpers";
import {
  clamp,
  maxPercentFor,
  TOP_PULL_GUARD,
} from "@/features/player/components/gesture-layer-helpers";
import { useGestureLayerStatePart } from "@/features/player/components/use-use-gesture-layer-state-part";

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
  } = props;
  const useGestureLayerStatePartResult = useGestureLayerStatePart();
  const { width, insets, startBrightnessRef } = useGestureLayerStatePartResult;
  const { startVolumeRef, dragBaseRef, dragTravelRef } =
    useGestureLayerStatePartResult;
  const { dragTokenRef, dragMovedRef, travelToDelta } =
    useGestureLayerStatePartResult;
  const { swipeSideRef, brightnessGrantedRef, activeSideRef } =
    useGestureLayerStatePartResult;
  const { pinchActiveRef, longPressActiveRef, applyNative } =
    useGestureLayerStatePartResult;
  const pan = Gesture.Pan()
    .minDistance(8)
    .onStart((e) => {
      dragTravelRef.current = 0;
      dragMovedRef.current = false;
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
      swipeSideRef.current = side;
      dragBaseRef.current =
        side === "brightness"
          ? startBrightnessRef.current
          : startVolumeRef.current;
      const token = ++dragTokenRef.current;
      onSwipeStart(side, dragBaseRef.current);
      const rebase = (fresh: number) => {
        if (dragTokenRef.current !== token) return;
        const nextBase = clamp(fresh, 0, maxPercentFor(side));
        dragBaseRef.current = nextBase;
        if (side === "brightness") startBrightnessRef.current = nextBase;
        else startVolumeRef.current = nextBase;
        if (!dragMovedRef.current) {
          onSwipeUpdate(nextBase);
          return;
        }
        const percent = clamp(
          nextBase + travelToDelta(dragTravelRef.current),
          0,
          maxPercentFor(side),
        );
        applyNative(side, percent);
        onSwipeUpdate(percent);
      };
      if (side === "brightness") {
        Brightness.getBrightnessAsync()
          .then((val) => rebase(val * 100))
          .catch(() => {});
      } else {
        VolumeManager.getVolume()
          .then((val) => {
            const v =
              typeof val === "number"
                ? val
                : val && typeof val.volume === "number"
                  ? val.volume
                  : 0;
            rebase(v * 100);
          })
          .catch(() => {});
      }
    })
    .onUpdate((e) => {
      const side = activeSideRef.current;
      if (!side) return;
      if (pinchActiveRef.current) {
        dragTokenRef.current += 1;
        activeSideRef.current = null;
        onSwipeEnd();
        return;
      }
      onControlsInteract();
      dragTravelRef.current = e.translationY;
      dragMovedRef.current = true;
      const percent = clamp(
        dragBaseRef.current + travelToDelta(e.translationY),
        0,
        maxPercentFor(side),
      );
      applyNative(side, percent);
      onSwipeUpdate(percent);
    })
    .onFinalize(() => {
      if (!activeSideRef.current) return;
      dragTokenRef.current += 1;
      activeSideRef.current = null;
      onSwipeEnd();
    })
    .runOnJS(true);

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

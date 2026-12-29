import { useRef } from "react";
import type { GestureLayerProps } from "@/features/player/components/gesture-layer-helpers";
import { useGestureLayerStatePart2Part } from "@/features/player/components/use-use-gesture-layer-state-part2-part";

export const useGestureLayerStatePart2 = (props: GestureLayerProps) => {
  const useGestureLayerStatePart2PartResult =
    useGestureLayerStatePart2Part(props);
  const { onSingleTap, onCenterTap, onDoubleTapLeft } =
    useGestureLayerStatePart2PartResult;
  const { onDoubleTapRight, onControlsInteract, onLongPressStart } =
    useGestureLayerStatePart2PartResult;
  const { onLongPressEnd, onPinch, width } =
    useGestureLayerStatePart2PartResult;
  const { pinchActiveRef, longPressActiveRef, pan } =
    useGestureLayerStatePart2PartResult;
  const { lastTapAt, pendingTap } = useGestureLayerStatePart2PartResult;
  const pinchAt = useRef(0);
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
    lastTapAt,
    pendingTap,
    pinchAt,
  };
};

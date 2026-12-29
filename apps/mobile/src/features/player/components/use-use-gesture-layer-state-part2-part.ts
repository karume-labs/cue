import { useRef } from "react";
import type { GestureLayerProps } from "@/features/player/components/gesture-layer-helpers";
import { useGestureLayerStatePart2PartPart } from "@/features/player/components/use-use-gesture-layer-state-part2-part-part";

export const useGestureLayerStatePart2Part = (props: GestureLayerProps) => {
  const useGestureLayerStatePart2PartPartResult =
    useGestureLayerStatePart2PartPart(props);
  const { onSingleTap, onCenterTap, onDoubleTapLeft } =
    useGestureLayerStatePart2PartPartResult;
  const { onDoubleTapRight, onControlsInteract, onLongPressStart } =
    useGestureLayerStatePart2PartPartResult;
  const { onLongPressEnd, onPinch, width } =
    useGestureLayerStatePart2PartPartResult;
  const { pinchActiveRef, longPressActiveRef, pan } =
    useGestureLayerStatePart2PartPartResult;
  const lastTapAt = useRef(0);
  const pendingTap = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Set while a pinch runs, so the fingers lifting off it are not read as a
  // tap on free space.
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
  };
};

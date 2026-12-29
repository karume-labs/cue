import { useEffect } from "react";
import {
  MIN_ITEMS,
  type QuickScrollBarProps,
  type ScrubPhase,
  THUMB_HEIGHT,
  TRACK_PAD,
} from "@/components/ui/quick-scroll-bar-values";
import { useQuickScrollBarStatePart } from "@/components/ui/use-use-quick-scroll-bar-state-part";
import { quickScrollThumbTop } from "@/lib/quick-scroll";

export type { QuickScrollBarProps, ScrubPhase };
export { MIN_ITEMS, THUMB_HEIGHT, TRACK_PAD };

// The rail sits in the 20 dp side padding of the rows, so it never covers the
// row buttons. The outer box is wider to give the bubble room to the left.
export const RAIL_WIDTH = 20;

export const BOX_WIDTH = 120;

export const BAR_WIDTH = 4;

export const BAR_RIGHT = 7;

export const useQuickScrollBarState = (props: QuickScrollBarProps) => {
  const {
    count,
    onScrub,
    topInset = 0,
    bottomInset = 0,
    rightOffset = 0,
  } = props;
  const useQuickScrollBarStatePartResult = useQuickScrollBarStatePart(props);
  const { railHeight, dragIndex, setDragIndex } =
    useQuickScrollBarStatePartResult;
  const { dragging, setDragging, railRef } = useQuickScrollBarStatePartResult;
  const { dragRef, labelRef, handleLayout } = useQuickScrollBarStatePartResult;
  const { responder, active } = useQuickScrollBarStatePartResult;
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  useEffect(() => {
    if (active) return;
    dragRef.current = null;
    setDragging(false);
  }, [active]);

  if (!active) return null;

  const thumbHeight = Math.min(
    THUMB_HEIGHT,
    Math.max(24, railHeight - TRACK_PAD * 2),
  );
  const activeIndex = Math.min(dragIndex ?? 0, count - 1);
  const thumbTop = quickScrollThumbTop(
    activeIndex,
    count,
    railHeight,
    thumbHeight,
    TRACK_PAD,
  );
  const bubbleTop = Math.min(
    Math.max(thumbTop + thumbHeight / 2 - 16, 4),
    Math.max(4, railHeight - 36),
  );
  return {
    activeIndex,
    bottomInset,
    bubbleTop,
    count,
    dragIndex,
    dragging,
    handleLayout,
    labelRef,
    onScrub,
    railRef,
    responder,
    rightOffset,
    setDragIndex,
    thumbHeight,
    thumbTop,
    topInset,
  };
};

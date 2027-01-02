import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PanResponder, type ViewInstance } from "react-native";
import { quickScrollIndexAt } from "@/lib/quick-scroll";

export type ScrubPhase = "start" | "move" | "end";

export interface QuickScrollBarProps {
  /** Number of items to move through. The bar hides below 8 items. */
  count: number;
  /** Bubble text for a 0-based index while the finger is down. */
  labelForIndex: (index: number) => string;
  /** Called when a drag starts, moves to a new index, and ends. */
  onScrub: (index: number, phase: ScrubPhase) => void;
  /** Shows the bar only while true (for example, while the list is in view). */
  visible?: boolean;
  /** Space kept clear at the top of the screen (status bar, header). */
  topInset?: number;
  /** Space kept clear at the bottom of the screen (tab bar, buttons). */
  bottomInset?: number;
  /** Space kept clear at the right side (safe area, tablet side pane). */
  rightOffset?: number;
}

// The rail sits in the 20 dp side padding of the rows, so it never covers the
// row buttons. The outer box is wider to give the bubble room to the left.
export const RAIL_WIDTH = 20;

export const BOX_WIDTH = 120;

export const BAR_WIDTH = 4;

export const BAR_RIGHT = 7;

export const THUMB_HEIGHT = 64;

export const TRACK_PAD = 16;

export const MIN_ITEMS = 8;

export const useQuickScrollBarState = ({
  count,
  labelForIndex,
  onScrub,
  visible = true,
  topInset = 0,
  bottomInset = 0,
  rightOffset = 0,
}: QuickScrollBarProps) => {
  const [railHeight, setRailHeight] = useState(0);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const railRef = useRef<ViewInstance>(null);
  const railTop = useRef(0);
  const railHeightRef = useRef(0);
  const dragRef = useRef<number | null>(null);
  const countRef = useRef(count);
  const labelRef = useRef(labelForIndex);
  const scrubRef = useRef(onScrub);
  countRef.current = count;
  labelRef.current = labelForIndex;
  scrubRef.current = onScrub;

  const handleLayout = () => {
    railRef.current?.measureInWindow((_x, y, _width, height) => {
      railTop.current = y;
      railHeightRef.current = height;
      setRailHeight(Math.round(height));
    });
  };

  const indexAt = useCallback((pageY: number) => {
    const height = railHeightRef.current;
    const thumb = Math.min(THUMB_HEIGHT, Math.max(24, height - TRACK_PAD * 2));
    return quickScrollIndexAt(
      pageY - railTop.current,
      height,
      thumb,
      countRef.current,
      TRACK_PAD,
    );
  }, []);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (event) => {
          const next = indexAt(event.nativeEvent.pageY);
          dragRef.current = next;
          setDragIndex(next);
          setDragging(true);
          scrubRef.current(next, "start");
        },
        onPanResponderMove: (_event, gesture) => {
          const next = indexAt(gesture.moveY);
          if (next === dragRef.current) return;
          dragRef.current = next;
          setDragIndex(next);
          scrubRef.current(next, "move");
        },
        onPanResponderRelease: () => {
          const last = dragRef.current;
          dragRef.current = null;
          setDragging(false);
          if (last != null) scrubRef.current(last, "end");
        },
        onPanResponderTerminate: () => {
          const last = dragRef.current;
          dragRef.current = null;
          setDragging(false);
          if (last != null) scrubRef.current(last, "end");
        },
      }),
    [indexAt],
  );

  const active = visible && count >= MIN_ITEMS;

  // A bar that hides mid-drag must not keep the drag state.
  useEffect(() => {
    if (active) return;
    dragRef.current = null;
    setDragging(false);
  }, [active]);
  return {
    active,
    bottomInset,
    count,
    dragIndex,
    dragging,
    handleLayout,
    labelRef,
    onScrub,
    railHeight,
    railRef,
    responder,
    rightOffset,
    setDragIndex,
    topInset,
  };
};

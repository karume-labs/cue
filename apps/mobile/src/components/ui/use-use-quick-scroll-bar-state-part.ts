import { useCallback, useMemo, useRef, useState } from "react";
import type { ViewInstance } from "react-native";
import { PanResponder } from "react-native";
import {
  MIN_ITEMS,
  type QuickScrollBarProps,
  THUMB_HEIGHT,
  TRACK_PAD,
} from "@/components/ui/quick-scroll-bar-values";
import { quickScrollIndexAt } from "@/lib/quick-scroll";

export const useQuickScrollBarStatePart = (props: QuickScrollBarProps) => {
  const { count, labelForIndex, onScrub, visible = true } = props;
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
  return {
    railHeight,
    dragIndex,
    setDragIndex,
    dragging,
    setDragging,
    railRef,
    dragRef,
    labelRef,
    handleLayout,
    responder,
    active,
  };
};

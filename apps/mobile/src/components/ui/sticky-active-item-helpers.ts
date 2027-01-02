import { useCallback, useMemo, useRef } from "react";
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  type ScrollView,
} from "react-native";
import {
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import { scheduleOnUI } from "react-native-worklets";
import type {
  StickyActiveHandle,
  StickyActiveList,
  StickyAxis,
  StickySurface,
} from "@/components/ui/sticky-active-item-types";
import { stickyRevealOffset } from "@/lib/sticky-active";

export type {
  StickyActiveHandle,
  StickyActiveList,
  StickyAxis,
  StickyScrollProps,
  StickySmoothScrollProps,
  StickySurface,
} from "@/components/ui/sticky-active-item-types";

export const useStickyActiveList = (
  axis: StickyAxis,
  options: { surface?: StickySurface; inset?: number } = {},
): StickyActiveList => {
  const surface = options.surface ?? "background";
  const inset = options.inset ?? 0;
  const offset = useSharedValue(0);
  const viewport = useSharedValue(0);
  const viewportRef = useRef(0);
  const active = useRef<StickyActiveHandle | null>(null);
  const scrollRef = useAnimatedRef<ScrollView>();

  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { width, height } = event.nativeEvent.layout;
      const size = axis === "vertical" ? height : width;
      viewportRef.current = size;
      viewport.value = size;
    },
    [axis, viewport],
  );

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { x, y } = event.nativeEvent.contentOffset;
      offset.value = axis === "vertical" ? y : x;
    },
    [axis, offset],
  );

  const onSmoothScroll = useAnimatedScrollHandler(
    (event) => {
      offset.value =
        axis === "vertical" ? event.contentOffset.y : event.contentOffset.x;
    },
    Platform.OS === "web" ? [axis] : undefined,
  );

  const attach = useCallback((handle: StickyActiveHandle) => {
    active.current = handle;
  }, []);

  const detach = useCallback((handle: StickyActiveHandle) => {
    if (active.current === handle) active.current = null;
  }, []);

  const reset = useCallback(() => {
    offset.value = 0;
  }, [offset]);

  const revealActive = useCallback(() => {
    const item = active.current;
    const viewportSize = viewportRef.current;
    if (!item || viewportSize <= 0) return;
    const target = stickyRevealOffset(item.layout, viewportSize);
    const x = axis === "vertical" ? 0 : target;
    const y = axis === "vertical" ? target : 0;
    scheduleOnUI(
      (toX: number, toY: number) => {
        "worklet";
        scrollTo(scrollRef, toX, toY, true);
      },
      x,
      y,
    );
  }, [axis, scrollRef]);

  const scrollProps = useMemo(
    () => ({ onScroll, onLayout }),
    [onLayout, onScroll],
  );
  const smoothScrollProps = useMemo(
    () => ({ onScroll: onSmoothScroll, onLayout }),
    [onLayout, onSmoothScroll],
  );

  return useMemo(
    () => ({
      axis,
      surface,
      inset,
      offset,
      viewport,
      attach,
      detach,
      reset,
      revealActive,
      scrollRef,
      scrollProps,
      smoothScrollProps,
    }),
    [
      axis,
      surface,
      inset,
      offset,
      viewport,
      attach,
      detach,
      reset,
      revealActive,
      scrollRef,
      scrollProps,
      smoothScrollProps,
    ],
  );
};

import { type ReactNode, useCallback, useEffect, useRef } from "react";
import {
  type LayoutChangeEvent,
  Platform,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import {
  StickyActiveHandle,
  StickyActiveList,
} from "@/components/ui/sticky-active-item-helpers";
import { type StickyItemLayout, stickyShift } from "@/lib/sticky-active";
import { useThemeColors } from "@/lib/use-theme-colors";

export {
  StickyAxis,
  StickySurface,
  useStickyActiveList,
} from "@/components/ui/sticky-active-item-helpers";
export { StickyActiveHandle, StickyActiveList };

// An active row in a scrolling list stays in view, like the pinned active link
// in the Vaunt admin sidebar. When the list scrolls past the active item it
// sticks to the top (or left) edge; while the item is still outside the fold
// it waits at the bottom (or right) edge. The current choice is always on
// screen, so nobody has to scroll back just to remember what is active.
//
// React Native has no `position: sticky`, so the active item moves itself
// along the list axis with a transform. Reanimated updates that transform on
// the UI thread straight from the scroll offset, so the pin keeps up with a
// swipe without jitter. It paints the list's own surface colour behind itself
// so the rows it covers stay hidden while it is pinned.

interface StickyActiveItemProps {
  list: StickyActiveList;
  active: boolean;
  style?: StyleProp<ViewStyle>;
  /** Gives the item's layout measured inside the scroll content. */
  onLayout?: (event: LayoutChangeEvent) => void;
  children: ReactNode;
}

/**
 * One item of a sticky-active list. Give it a stable `key` at the map site.
 * It must sit directly in the scroll content so its measured position is the
 * same space the scroll offset uses.
 */
export const StickyActiveItem = ({
  list,
  active,
  style,
  onLayout: onOuterLayout,
  children,
}: StickyActiveItemProps) => {
  const colors = useThemeColors();
  const start = useSharedValue(0);
  const size = useSharedValue(0);
  const measured = useRef<StickyItemLayout>({ start: 0, size: 0 });
  const handle = useRef<StickyActiveHandle>({
    layout: measured.current,
  }).current;

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { x, y, width, height } = event.nativeEvent.layout;
      const next =
        list.axis === "vertical"
          ? { start: y, size: height }
          : { start: x, size: width };
      measured.current = next;
      handle.layout = next;
      start.value = next.start;
      size.value = next.size;
      onOuterLayout?.(event);
    },
    [handle, list.axis, onOuterLayout, size, start],
  );

  useEffect(() => {
    handle.layout = measured.current;
    if (!active) {
      list.detach(handle);
      return;
    }
    list.attach(handle);
    return () => list.detach(handle);
  }, [active, handle, list]);

  const { axis, inset, offset, viewport } = list;
  const animatedStyle = useAnimatedStyle(
    () => {
      const shift = active
        ? stickyShift(
            { start: start.value, size: size.value },
            offset.value,
            viewport.value,
            inset,
          )
        : 0;
      return {
        transform: [
          axis === "vertical" ? { translateY: shift } : { translateX: shift },
        ],
      };
    },
    Platform.OS === "web"
      ? [active, axis, inset, offset, size, start, viewport]
      : undefined,
  );

  const surfaceColor =
    list.surface === "card"
      ? colors.card
      : list.surface === "popover"
        ? colors.popover
        : colors.background;

  return (
    <Animated.View
      onLayout={handleLayout}
      style={[
        animatedStyle,
        active ? { zIndex: 2, backgroundColor: surfaceColor } : null,
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
};

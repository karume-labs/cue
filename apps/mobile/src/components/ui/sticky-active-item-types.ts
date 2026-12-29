import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
} from "react-native";
import type {
  AnimatedRef,
  ScrollHandlerProcessed,
  SharedValue,
} from "react-native-reanimated";
import type { StickyItemLayout } from "@/lib/sticky-active";

export type StickyAxis = "vertical" | "horizontal";

export type StickySurface = "background" | "card" | "popover";

export interface StickyActiveHandle {
  layout: StickyItemLayout;
}

export interface StickyScrollProps {
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onLayout: (event: LayoutChangeEvent) => void;
}

export interface StickySmoothScrollProps {
  onScroll: ScrollHandlerProcessed<Record<string, unknown>>;
  onLayout: (event: LayoutChangeEvent) => void;
}

export interface StickyActiveList {
  axis: StickyAxis;
  surface: StickySurface;
  inset: number;
  offset: SharedValue<number>;
  viewport: SharedValue<number>;
  /** Mark one item as active; it pins itself inside the viewport. */
  attach: (handle: StickyActiveHandle) => void;
  /** Call when the active item is no longer active, or unmounts. */
  detach: (handle: StickyActiveHandle) => void;
  /** A sheet reopened with a fresh scroll: start measuring from the top. */
  reset: () => void;
  /** Scroll the list so the active item sits centered in view. */
  revealActive: () => void;
  scrollRef: AnimatedRef<ScrollView>;
  /** Plain JS props for ScrollView and BottomSheetScrollView. */
  scrollProps: StickyScrollProps;
  /** UI-thread props for Reanimated's Animated.ScrollView. */
  smoothScrollProps: StickySmoothScrollProps;
}

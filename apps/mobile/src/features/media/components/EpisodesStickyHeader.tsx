import { useRef } from "react";
import { type LayoutChangeEvent, View, type ViewInstance } from "react-native";
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EpisodesHeaderContent } from "@/features/media/components/EpisodesHeaderContent";
import { useMediaDetailScroll } from "@/features/media/components/media-detail-scroll-context";
import type { useEpisodesSectionState } from "@/features/media/components/use-episodes-section-state";

interface EpisodesStickyHeaderProps {
  state: ReturnType<typeof useEpisodesSectionState>;
  /** Height of the whole episodes block: header plus rows. */
  outerHeight: number;
}

// Pins the episode controls just below the floating back button while the
// rows scroll under them. The transform follows the scroll offset on the UI
// thread, and the header keeps its height while pinned so no layout changes
// can shake it. The header stops at the end of the episode list, so it never
// hides what follows the list.
export const EpisodesStickyHeader = ({
  state,
  outerHeight,
}: EpisodesStickyHeaderProps) => {
  const insets = useSafeAreaInsets();
  const fallbackScroll = useSharedValue(0);
  const scrollOffset = useMediaDetailScroll() ?? fallbackScroll;
  const headerRef = useRef<ViewInstance>(null);
  const headerTop = useSharedValue(0);
  const headerHeight = useSharedValue(0);
  const ready = useSharedValue(0);
  const stickyTop = insets.top + 56;

  const maxOffset = useDerivedValue(() =>
    Math.max(0, outerHeight - headerHeight.value),
  );
  const offset = useDerivedValue(() => {
    if (ready.value === 0 || outerHeight <= 0) return 0;
    const pin = Math.max(0, scrollOffset.value + stickyTop - headerTop.value);
    return Math.min(pin, maxOffset.value);
  });
  const pinnedStyle = useAnimatedStyle(() => ({
    opacity: offset.value > 0 ? 1 : 0,
  }));

  const handleLayout = (event: LayoutChangeEvent) => {
    headerHeight.value = event.nativeEvent.layout.height;
    // Measure again even while pinned: a layout or screen size change can move
    // the resting top. The transform is removed from the measured position, so
    // the stored top is always the real one.
    const getScrollY = state.getScrollY;
    const measure = (attempt: number) => {
      headerRef.current?.measureInWindow((_x, y) => {
        if (y <= 0 && attempt < 4) {
          requestAnimationFrame(() => measure(attempt + 1));
          return;
        }
        headerTop.value = y - offset.value + (getScrollY?.() ?? 0);
        ready.value = 1;
      });
    };
    requestAnimationFrame(() => measure(0));
  };

  return (
    <Animated.View
      className="-mx-5"
      style={{
        transform: [{ translateY: offset }],
        zIndex: 30,
        elevation: 6,
      }}
    >
      <Animated.View
        pointerEvents="none"
        className="absolute left-0 right-0 bg-background"
        style={[{ top: -stickyTop, height: stickyTop + 1 }, pinnedStyle]}
      />
      <View
        ref={headerRef}
        onLayout={handleLayout}
        className="bg-background px-5 pb-1"
      >
        <EpisodesHeaderContent state={state} />
        <Animated.View
          pointerEvents="none"
          className="absolute left-0 right-0 bottom-0 h-px bg-border/40"
          style={pinnedStyle}
        />
      </View>
    </Animated.View>
  );
};

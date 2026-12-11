import { useCallback } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { Animated, Easing } from "react-native";
import { TAB_BAR_HEIGHT, TAB_BAR_MARGIN } from "@/lib/constants";

// The bottom tab bar slides away while the user reads down a list, and comes
// back on the first pull up. One Animated value drives it, so every tab screen
// shares the same behaviour and the motion stays on the UI thread.

// 0 is shown, 1 is hidden.
export const tabBarShift = new Animated.Value(0);

// How far the bar travels: its own height plus its margins, so it leaves the
// screen completely.
const HIDDEN_OFFSET = TAB_BAR_HEIGHT + TAB_BAR_MARGIN + 64;

let lastOffset = 0;
let shown = true;

const animateTo = (value: number) => {
  Animated.timing(tabBarShift, {
    toValue: value,
    duration: 190,
    easing: Easing.out(Easing.quad),
    useNativeDriver: true,
  }).start();
};

export const showTabBar = () => {
  if (shown && lastOffset === 0) return;
  shown = true;
  animateTo(0);
};

const hideTabBar = () => {
  if (!shown) return;
  shown = false;
  animateTo(1);
};

/** Feeds one scroll offset into the rule. */
export const handleTabBarScroll = (offset: number) => {
  // At the top the bar is always there.
  if (offset <= 12) {
    lastOffset = offset;
    showTabBar();
    return;
  }
  const delta = offset - lastOffset;
  if (delta > 12) {
    lastOffset = offset;
    hideTabBar();
    return;
  }
  if (delta < -12) {
    lastOffset = offset;
    showTabBar();
  }
};

/** Ready-made props for a ScrollView, FlatList or FlashList. */
export const useTabBarScroll = () => {
  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      handleTabBarScroll(event.nativeEvent.contentOffset.y);
    },
    [],
  );
  return { onScroll, scrollEventThrottle: 16 };
};

export const TAB_BAR_HIDDEN_OFFSET = HIDDEN_OFFSET;

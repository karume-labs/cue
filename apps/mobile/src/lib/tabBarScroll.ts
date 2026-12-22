import { useCallback } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { Animated, Easing } from "react-native";
import { TAB_BAR_HEIGHT, TAB_BAR_MARGIN } from "@/lib/constants";

// The bottom tab bar slides away while the user reads down a list, and comes
// back when the list stops moving or the user pulls up. One Animated value
// drives it, so every tab screen shares the same behaviour and the motion
// stays on the UI thread.

// 0 is shown, 1 is hidden.
export const tabBarShift = new Animated.Value(0);

// How far the bar travels: its own height plus its margins, so it leaves the
// screen completely.
const HIDDEN_OFFSET = TAB_BAR_HEIGHT + TAB_BAR_MARGIN + 64;

// The bar comes back this long after the last scroll event, even if the list
// only moved a little or stopped without a momentum event.
const IDLE_SHOW_MS = 220;

let lastOffset = 0;
let shown = true;
let idleTimer: ReturnType<typeof setTimeout> | null = null;

const animateTo = (value: number) => {
  Animated.timing(tabBarShift, {
    toValue: value,
    duration: 190,
    easing: Easing.out(Easing.quad),
    useNativeDriver: true,
  }).start();
};

const clearIdle = () => {
  if (idleTimer) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
};

export const showTabBar = () => {
  clearIdle();
  if (shown) return;
  shown = true;
  animateTo(0);
};

const hideTabBar = () => {
  if (!shown) return;
  shown = false;
  animateTo(1);
};

// After scrolling stops (or slows down), the bar returns. Scroll-end events
// also call this, so a finger lift shows the bar at once.
export const scheduleTabBarShow = () => {
  clearIdle();
  idleTimer = setTimeout(() => {
    idleTimer = null;
    showTabBar();
  }, IDLE_SHOW_MS);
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
  lastOffset = offset;
  if (delta > 10) {
    hideTabBar();
  } else if (delta < -10) {
    showTabBar();
  }
  // Any scroll can stop without moving far enough to trigger the show rule.
  scheduleTabBarShow();
};

/** Ready-made props for a ScrollView, FlatList or FlashList. */
export const useTabBarScroll = () => {
  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      handleTabBarScroll(event.nativeEvent.contentOffset.y);
    },
    [],
  );
  return {
    onScroll,
    onScrollEndDrag: scheduleTabBarShow,
    onMomentumScrollEnd: scheduleTabBarShow,
    scrollEventThrottle: 16,
  };
};

export const TAB_BAR_HIDDEN_OFFSET = HIDDEN_OFFSET;

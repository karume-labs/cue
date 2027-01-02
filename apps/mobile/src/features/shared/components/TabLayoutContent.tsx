import { Tabs } from "expo-router";
import { Animated } from "react-native";
import { BottomBar } from "@/features/shared/components/BottomBar";
import { SideRail } from "@/features/shared/components/SideRail";
import type { useTabLayoutState } from "@/features/shared/components/TabLayoutState";
import {
  styles,
  tabLongPressListeners,
} from "@/features/shared/components/TabLayoutState";
import { tabBarReserve } from "@/lib/constants";
import { SIDE_RAIL_GUTTER, SIDE_RAIL_WIDTH } from "@/lib/responsive";
import { TAB_BAR_HIDDEN_OFFSET, tabBarShift } from "@/lib/tab-bar-scroll";

interface TabLayoutContentProps {
  state: ReturnType<typeof useTabLayoutState>;
}

// Only these routes are tabs. Search and Downloads live in the (tabs) group
// but are not tabs: they open as their own pages, so they draw no bar.
const TAB_ROUTES = new Set(["discover", "library", "moments", "settings"]);

// Expo Router 58 types the tab route without the nested stack state that the
// navigator still attaches at run time. Read it only when it is present.
const nestedStackIndex = (route: object) => {
  if (!("state" in route)) return 0;
  const nested = route.state;
  if (typeof nested !== "object" || nested === null || !("index" in nested)) {
    return 0;
  }
  return typeof nested.index === "number" ? nested.index : 0;
};

export const TabLayoutContent = ({ state }: TabLayoutContentProps) => {
  const { colors, insets, sideRail } = state;
  return (
    <Tabs
      screenListeners={tabLongPressListeners}
      tabBar={(props) => {
        // The bar belongs to a tab's own screen. The index is the stack
        // inside the focused tab: 0 is the tab screen, anything above it is a
        // page pushed on top of it - Settings > About, Storage or Karume Labs
        // - and those pages get the screen to themselves.
        const focused = props.state.routes[props.state.index];
        if (!focused || !TAB_ROUTES.has(focused.name)) return null;
        if (nestedStackIndex(focused) > 0) return null;
        if (sideRail) return <SideRail {...props} />;
        return (
          // The slot floats over the screen with no background of its own, so
          // content shows around the pill. `box-none` lets touches outside the
          // pill reach the content behind it.
          <Animated.View
            pointerEvents="box-none"
            style={[
              styles.tabBarSlot,
              {
                height: tabBarReserve(insets.bottom),
                transform: [
                  {
                    translateY: tabBarShift.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, TAB_BAR_HIDDEN_OFFSET],
                    }),
                  },
                ],
              },
            ]}
          >
            <BottomBar {...props} />
          </Animated.View>
        );
      }}
      screenOptions={{
        headerShown: false,
        // A tab that is off screen keeps its state but stops re-rendering. A
        // theme switch then only restyles the screen you are looking at, not
        // the whole app, which is what made the switch take about a second.
        freezeOnBlur: true,
        sceneStyle: {
          backgroundColor: colors.background,
          // The floating rail sits on the left. Keep its strip free so screen
          // content never goes under it.
          paddingLeft: sideRail ? SIDE_RAIL_WIDTH + SIDE_RAIL_GUTTER * 2 : 0,
        },
      }}
    >
      <Tabs.Screen name="discover" options={{ title: "Home" }} />
      <Tabs.Screen name="library" options={{ title: "Library" }} />
      <Tabs.Screen name="moments" options={{ title: "Moments" }} />
      <Tabs.Screen name="settings" options={{ title: "Settings" }} />
      {/* Downloads is no longer a tab; the route stays for deep links and is
          shown inside Library. Search is not a tab either: the Home search
          icon opens its page. */}
      <Tabs.Screen name="search" options={{ href: null }} />
      <Tabs.Screen name="downloads" options={{ href: null }} />
    </Tabs>
  );
};

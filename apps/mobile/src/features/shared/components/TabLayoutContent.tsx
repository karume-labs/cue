import { Tabs } from "expo-router";
import { BottomTabBar } from "expo-router/build/react-navigation/bottom-tabs";
import { Compass, Library, Scissors, Settings } from "lucide-react-native";
import { Animated } from "react-native";
import { SideRail } from "@/features/shared/components/SideRail";
import { TabIcon } from "@/features/shared/components/TabIcon";
import type { useTabLayoutState } from "@/features/shared/components/TabLayoutState";
import {
  styles,
  tabPressListeners,
} from "@/features/shared/components/TabLayoutState";
import { SHADOW } from "@/lib/colors";
import { TAB_BAR_HEIGHT, TAB_BAR_MARGIN, tabBarReserve } from "@/lib/constants";
import { SIDE_RAIL_GUTTER, SIDE_RAIL_WIDTH } from "@/lib/responsive";
import { TAB_BAR_HIDDEN_OFFSET, tabBarShift } from "@/lib/tab-bar-scroll";

interface TabLayoutContentProps {
  state: ReturnType<typeof useTabLayoutState>;
}

export const TabLayoutContent = ({ state }: TabLayoutContentProps) => {
  const { colors, insets, sideRail } = state;
  return (
    <Tabs
      screenListeners={tabPressListeners}
      tabBar={(props) => {
        // The bar belongs to a tab's own screen. The index is the stack
        // inside the focused tab: 0 is the tab screen, anything above it is a
        // page pushed on top of it - Settings > About, Storage or Karume Labs
        // - and those pages get the screen to themselves.
        const focused = props.state.routes[props.state.index];
        if ((focused.state?.index ?? 0) > 0) return null;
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
            <BottomTabBar {...props} />
          </Animated.View>
        );
      }}
      screenOptions={{
        headerShown: false,
        // A tab that is off screen keeps its state but stops re-rendering. A
        // theme switch then only restyles the screen you are looking at, not
        // the whole app, which is what made the switch take about a second.
        freezeOnBlur: true,
        tabBarShowLabel: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarStyle: {
          position: "absolute",
          // Margins, not left/right: on this phone a fixed width or left/right
          // was ignored and the bar ran past the screen edges.
          marginHorizontal: 32,
          bottom: insets.bottom + TAB_BAR_MARGIN,
          height: TAB_BAR_HEIGHT,
          // Rounded md like every other card in the app, not a full pill.
          borderRadius: 14,
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.card,
          // A little room above and below the icons keeps them centred and
          // stops them touching the rounded edge.
          paddingTop: 10,
          paddingBottom: 10,
          paddingHorizontal: 12,
          elevation: 8,
          shadowColor: SHADOW,
          shadowOpacity: 0.2,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
        },
        tabBarItemStyle: {
          alignItems: "center",
          justifyContent: "center",
        },
        sceneStyle: {
          backgroundColor: colors.background,
          // The floating rail sits on the left. Keep its strip free so screen
          // content never goes under it.
          paddingLeft: sideRail ? SIDE_RAIL_WIDTH + SIDE_RAIL_GUTTER * 2 : 0,
        },
      }}
    >
      <Tabs.Screen
        name="discover"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon as={Compass} color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: "Library",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon as={Library} color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="clips"
        options={{
          title: "Clips",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon as={Scissors} color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon as={Settings} color={color} focused={focused} />
          ),
        }}
      />
      {/* Downloads is no longer a tab; the route stays for deep links and is
          shown inside Library. */}
      <Tabs.Screen name="downloads" options={{ href: null }} />
    </Tabs>
  );
};

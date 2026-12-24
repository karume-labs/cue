import { Tabs } from "expo-router";
// The bar is drawn by the tab navigator itself, wrapped in an Animated.View so
// it can slide away while a list is read. expo-router ships this bar with the
// navigator; the package root does not re-export it.
import { BottomTabBar } from "expo-router/build/react-navigation/bottom-tabs";
import { Compass, Library, Scissors, Settings } from "lucide-react-native";
import type React from "react";
import { Animated, type ColorValue, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { TAB_BAR_HEIGHT, TAB_BAR_MARGIN } from "@/lib/constants";
import { TAB_BAR_HIDDEN_OFFSET, tabBarShift } from "@/lib/tabBarScroll";
import { useThemeColors } from "@/lib/useThemeColors";

// The slot only positions the bar: the bar itself keeps its own absolute
// placement and margins from screenOptions.
const styles = StyleSheet.create({
  tabBarSlot: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
});

// The active tab is an icon with no label, so it also gets a small rounded
// pill behind it. Colour alone is too easy to miss.
const TabIcon: React.FC<{
  // biome-ignore lint/suspicious/noExplicitAny: lucide icon component
  as: any;
  color: ColorValue;
  focused: boolean;
}> = ({ as, color, focused }) => (
  <View
    className={`h-8 items-center justify-center rounded-md px-3 ${
      focused ? "bg-primary/15" : ""
    }`}
  >
    <Icon as={as} color={color} size={23} />
  </View>
);

// The bar floats in the middle of the screen with a margin on both sides: a
// bar that touches the edges looks like part of the system chrome.

// Four tabs: Home, Library, Clips, Settings. Downloads moved inside the
// Library screen and Clips took its slot (I1-I3). The bar floats over the
// content: a rounded card with a shadow, icon only, no labels. The tab screens
// keep `tabBarSpace` room under their last item so nothing hides behind it.
// A page pushed inside a tab - Settings > About, Storage, Karume Labs - is not
// a tab screen, so it draws no bar and keeps the screen to itself.
const TabLayout: React.FC = () => {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      tabBar={(props) => {
        // The bar belongs to a tab's own screen. The index is the stack
        // inside the focused tab: 0 is the tab screen, anything above it is a
        // page pushed on top of it - Settings > About, Storage or Karume Labs
        // - and those pages get the screen to themselves.
        const focused = props.state.routes[props.state.index];
        if ((focused.state?.index ?? 0) > 0) return null;
        return (
          <Animated.View
            pointerEvents="box-none"
            style={[
              styles.tabBarSlot,
              {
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
          shadowColor: "#000000",
          shadowOpacity: 0.2,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
        },
        tabBarItemStyle: {
          alignItems: "center",
          justifyContent: "center",
        },
        sceneStyle: { backgroundColor: colors.background },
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

export default TabLayout;

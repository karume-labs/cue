import { Tabs } from "expo-router";
import { Compass, Highlighter, Library, Settings } from "lucide-react-native";
import type React from "react";
import { type ColorValue, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { TAB_BAR_HEIGHT, TAB_BAR_MARGIN } from "@/lib/constants";
import { useThemeColors } from "@/lib/useThemeColors";

// The active tab is an icon with no label, so it also gets a small rounded
// pill behind it. Colour alone is too easy to miss.
const TabIcon: React.FC<{
  // biome-ignore lint/suspicious/noExplicitAny: lucide icon component
  as: any;
  color: ColorValue;
  focused: boolean;
}> = ({ as, color, focused }) => (
  <View
    className={`h-7 items-center justify-center rounded-full px-3 ${
      focused ? "bg-primary/15" : ""
    }`}
  >
    <Icon as={as} color={color} size={23} />
  </View>
);

// The bar floats in the middle of the screen with a margin on both sides: a
// bar that touches the edges looks like part of the system chrome.

// Four tabs: Home, Library, Highlights, Settings. Downloads moved inside the
// Library screen and Highlights took its slot (I1-I3). The bar floats over the
// content: a rounded card with a shadow, icon only, no labels. The tab screens
// keep `tabBarSpace` room under their last item so nothing hides behind it.
const TabLayout: React.FC = () => {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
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
          borderRadius: TAB_BAR_HEIGHT / 2,
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.card,
          // The library puts the icons at the top of the box; this small top
          // padding centres them in the bar.
          paddingTop: 10,
          paddingBottom: 0,
          paddingHorizontal: 10,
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
        name="highlights"
        options={{
          title: "Highlights",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon as={Highlighter} color={color} focused={focused} />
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

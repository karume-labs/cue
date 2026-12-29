import type { BottomTabBar } from "expo-router/build/react-navigation/bottom-tabs";
import type React from "react";
import type { ColorValue } from "react-native";
import { Animated, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { styles } from "@/features/shared/components/TabLayoutState";
import { SHADOW } from "@/lib/colors";
import { SIDE_RAIL_GUTTER, SIDE_RAIL_WIDTH } from "@/lib/responsive";
import { tabBarShift } from "@/lib/tab-bar-scroll";
import { useThemeColors } from "@/lib/use-theme-colors";

interface TabBarIconProps {
  color: ColorValue;
  focused: boolean;
  size: number;
}

// Four tabs: Home, Library, Clips, Settings. Downloads moved inside the
// Library screen and Clips took its slot (I1-I3). The bar is a rounded card
// with a shadow, icon only, no labels. It floats over the screen like the
// bottom bar, and tab screens keep clear space so their last item stays
// reachable.
// A page pushed inside a tab - Settings > About, Storage, Karume Labs - is not
// a tab screen, so it draws no bar and keeps the screen to itself.
// On expanded windows (tablets on their side, large windows) the tabs move
// from a bottom bar to a side rail on the left. The rail is the same floating
// card, turned on its side and centred vertically. It floats over the screen
// content too, so screens keep the full width and stay centred like a phone.
export const SideRail: React.FC<React.ComponentProps<typeof BottomTabBar>> = ({
  state,
  descriptors,
  navigation,
}) => {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const visible = state.routes.filter((route) => {
    if (route.name === "downloads") return false;
    const options = descriptors[route.key]?.options as
      | { href?: unknown }
      | undefined;
    return options?.href !== null;
  });
  // Keep the rail clear of a side camera cutout or notch.
  const gutter = SIDE_RAIL_GUTTER + insets.left;
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.sideRailSlot,
        {
          left: gutter,
          transform: [
            {
              translateX: tabBarShift.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -(gutter + SIDE_RAIL_WIDTH + 24)],
              }),
            },
          ],
        },
      ]}
    >
      <View
        style={{
          width: SIDE_RAIL_WIDTH,
          paddingVertical: 10,
          paddingHorizontal: 12,
          gap: 4,
          alignItems: "center",
          borderRadius: 14,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.card,
          elevation: 8,
          shadowColor: SHADOW,
          shadowOpacity: 0.2,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
        }}
      >
        {visible.map((route) => {
          const focused = state.routes[state.index]?.key === route.key;
          const options = descriptors[route.key]?.options as
            | {
                title?: string;
                tabBarIcon?: (props: TabBarIconProps) => React.ReactNode;
              }
            | undefined;
          const color = focused ? colors.primary : colors.mutedForeground;
          return (
            <Pressable
              key={route.key}
              onPress={() => {
                const event = navigation.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  navigation.navigate(route.name as never);
                }
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={options?.title ?? route.name}
              style={{
                width: "100%",
                height: 48,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {options?.tabBarIcon?.({ color, focused, size: 23 })}
            </Pressable>
          );
        })}
      </View>
    </Animated.View>
  );
};

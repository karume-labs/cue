import type { BottomTabBar } from "expo-router/build/react-navigation/bottom-tabs";
import type React from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TabIcon } from "@/features/shared/components/TabIcon";
import { announceTabLabel } from "@/features/shared/components/TabLayoutState";
import { SHADOW } from "@/lib/colors";
import {
  TAB_BAR_HEIGHT,
  TAB_BAR_MARGIN,
  TAB_BAR_PADDING,
  TAB_BAR_WIDTH,
} from "@/lib/constants";
import { useThemeColors } from "@/lib/use-theme-colors";

interface TabOptions {
  title?: string;
}

// The floating bottom bar: a compact pill centred in the window, with four
// equal icon slots. The hidden Search and Downloads routes are left out so
// there are no empty slots and the icons sit in the middle of the pill.
export const BottomBar: React.FC<React.ComponentProps<typeof BottomTabBar>> = ({
  state,
  descriptors,
  navigation,
}) => {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const visible = state.routes.filter(
    (route) => route.name !== "downloads" && route.name !== "search",
  );
  return (
    <View
      pointerEvents="box-none"
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "flex-end",
        paddingBottom: insets.bottom + TAB_BAR_MARGIN,
      }}
    >
      <View
        style={{
          width: TAB_BAR_WIDTH,
          height: TAB_BAR_HEIGHT,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: TAB_BAR_PADDING,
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
            | TabOptions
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
              onLongPress={() => announceTabLabel(route.name)}
              accessibilityRole="button"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={options?.title ?? route.name}
              style={{
                flex: 1,
                height: "100%",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <TabIcon name={route.name} color={color} focused={focused} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

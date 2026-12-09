import { Tabs } from "expo-router";
import { Compass, Highlighter, Library, Settings } from "lucide-react-native";
import type React from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  BACKGROUND,
  BORDER,
  CARD,
  FOREGROUND,
  MUTED_FOREGROUND,
  PRIMARY,
} from "@/lib/colors";

// Bottom bar: rounded top corners, a pill behind the active icon and a label
// only on the active tab. Downloads moved inside Library, and Highlights took
// its slot (I1-I3).
const CueTabBar = ({ state, descriptors, navigation }: any) => {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        backgroundColor: CARD,
        borderTopColor: BORDER,
        borderTopWidth: 1,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingBottom: Math.max(insets.bottom, 10),
        paddingTop: 8,
        paddingHorizontal: 12,
        flexDirection: "row",
        elevation: 12,
      }}
    >
      {state.routes.map((route: any, index: number) => {
        const { options } = descriptors[route.key];
        const label = options.title ?? route.name;
        const focused = state.index === index;
        const color = focused ? PRIMARY : MUTED_FOREGROUND;

        const onPress = () => {
          const event = navigation.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <View key={route.key} style={{ flex: 1, alignItems: "center" }}>
            <View
              onTouchEnd={onPress}
              accessibilityRole="button"
              accessibilityState={focused ? { selected: true } : {}}
              accessibilityLabel={label}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                paddingHorizontal: focused ? 14 : 10,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: focused ? `${PRIMARY}22` : "transparent",
              }}
            >
              {options.tabBarIcon?.({ color, focused, size: 22 })}
              {focused && (
                <Text
                  style={{ color: FOREGROUND, fontSize: 12, fontWeight: "700" }}
                >
                  {label}
                </Text>
              )}
            </View>
            {options.tabBarBadge}
          </View>
        );
      })}
    </View>
  );
};

const TabLayout: React.FC = () => {
  return (
    <Tabs
      tabBar={(props) => <CueTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: PRIMARY,
        tabBarInactiveTintColor: MUTED_FOREGROUND,
        sceneStyle: { backgroundColor: BACKGROUND },
      }}
    >
      <Tabs.Screen
        name="discover"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }: any) => (
            <Icon
              as={Compass}
              color={color}
              size={22}
              className={focused ? "fill-primary/20" : ""}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: "Library",
          tabBarIcon: ({ color }: any) => (
            <Icon as={Library} color={color} size={22} />
          ),
        }}
      />
      <Tabs.Screen
        name="highlights"
        options={{
          title: "Highlights",
          tabBarIcon: ({ color }: any) => (
            <Icon as={Highlighter} color={color} size={22} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ color }: any) => (
            <Icon as={Settings} color={color} size={22} />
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

import { Tabs } from "expo-router";
import { Compass, Highlighter, Library, Settings } from "lucide-react-native";
import type React from "react";
import { Icon } from "@/components/ui/icon";
import {
  BACKGROUND,
  BORDER,
  CARD,
  FOREGROUND,
  MUTED_FOREGROUND,
  PRIMARY,
} from "@/lib/colors";

// Four tabs: Home, Library, Highlights, Settings. Downloads moved inside the
// Library screen and Highlights took its slot (I1-I3). The bar uses the design
// tokens only: card surface, rounded top corners, violet active tint and a
// label on every tab.
const TabLayout: React.FC = () => {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarActiveTintColor: PRIMARY,
        tabBarInactiveTintColor: MUTED_FOREGROUND,
        tabBarStyle: {
          backgroundColor: CARD,
          borderTopColor: BORDER,
          borderTopWidth: 1,
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          height: 64,
          paddingTop: 6,
          paddingBottom: 8,
          position: "absolute",
        },
        sceneStyle: { backgroundColor: BACKGROUND },
      }}
    >
      <Tabs.Screen
        name="discover"
        options={{
          title: "Home",
          tabBarIcon: ({ color }) => <Icon as={Compass} color={color} />,
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: "Library",
          tabBarIcon: ({ color }) => <Icon as={Library} color={color} />,
        }}
      />
      <Tabs.Screen
        name="highlights"
        options={{
          title: "Highlights",
          tabBarIcon: ({ color }) => <Icon as={Highlighter} color={color} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ color }) => <Icon as={Settings} color={color} />,
        }}
      />
      {/* Downloads is no longer a tab; the route stays for deep links and is
          shown inside Library. */}
      <Tabs.Screen name="downloads" options={{ href: null }} />
    </Tabs>
  );
};

export default TabLayout;

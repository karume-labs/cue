import { Stack } from "expo-router";
import type React from "react";
import { useThemeColors } from "@/lib/use-theme-colors";

const SettingsLayout: React.FC = () => {
  const colors = useThemeColors();
  return (
    <Stack screenOptions={{ freezeOnBlur: true }}>
      <Stack.Screen
        name="index"
        options={{
          headerTitle: "Settings",
          headerShown: true,
          headerStyle: { backgroundColor: colors.background },
          headerShadowVisible: false,
          headerTintColor: colors.foreground,
        }}
      />
      <Stack.Screen
        name="storage"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="about"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="attributions"
        options={{
          headerShown: false,
        }}
      />
    </Stack>
  );
};

export default SettingsLayout;

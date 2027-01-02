import { Stack } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { TouchableOpacity } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { goBackFromOnboardingSettings } from "@/features/onboarding/onboarding-settings-back";
import { SettingsScreenContent } from "@/features/settings/components/SettingsScreenContent";
import { useSettingsScreenState } from "@/features/settings/components/use-settings-screen-state";
import { useThemeColors } from "@/lib/use-theme-colors";

// Settings opened from onboarding is a pushed screen, not the Settings tab.
// The onboarding screen stays underneath, so Back returns to the same step
// with every answer still in place.
const OnboardingSettingsScreen = () => {
  const state = useSettingsScreenState();
  const colors = useThemeColors();
  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: "Settings",
          headerStyle: { backgroundColor: colors.background },
          headerShadowVisible: false,
          headerTintColor: colors.foreground,
          headerBackVisible: false,
          headerLeft: () => (
            <TouchableOpacity
              onPress={goBackFromOnboardingSettings}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Back to onboarding"
              className="flex-row items-center gap-1 pr-4"
            >
              <Icon as={ChevronLeft} size={22} className="text-foreground" />
              <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
                Onboarding
              </Text>
            </TouchableOpacity>
          ),
        }}
      />
      <SettingsScreenContent state={state} />
    </>
  );
};

export default OnboardingSettingsScreen;

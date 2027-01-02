import type { ReactNode } from "react";
import { Text } from "@/components/ui/Text";
import type { SettingsFocus } from "@/features/settings/settings-links";
import { openSettings } from "@/features/settings/settings-links";
import { useOnboardingStore } from "@/stores/onboarding-store";

interface SettingsLinkProps {
  focus: SettingsFocus;
  label: string;
  children: ReactNode;
  onBeforeOpen?: () => void;
}

export const SettingsLink = ({
  focus,
  label,
  children,
  onBeforeOpen,
}: SettingsLinkProps) => {
  const hasSeenOnboarding = useOnboardingStore(
    (store) => store.hasSeenOnboarding,
  );
  return (
    <Text
      onPress={() => {
        onBeforeOpen?.();
        openSettings(focus, !hasSeenOnboarding);
      }}
      accessibilityRole="link"
      accessibilityLabel={label}
      className="font-semibold text-primary underline"
    >
      {children}
    </Text>
  );
};

import { ChevronRight, Hand, RotateCcw, Sparkles } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Switch } from "@/components/ui/Switch";
import { Text } from "@/components/ui/Text";
import {
  SettingsSearchGroup,
  SettingsSearchItem,
} from "@/features/settings/components/SettingsSearchProvider";
import type { useSettingsScreenState } from "@/features/settings/components/use-settings-screen-state";

interface SettingsGeneralSectionProps {
  state: ReturnType<typeof useSettingsScreenState>;
}

export const SettingsGeneralSection = ({
  state,
}: SettingsGeneralSectionProps) => {
  const {
    helpersEnabled,
    resetOnboarding,
    setTipsEnabled,
    tipsEnabled,
    updateSettings,
  } = state;
  return (
    <SettingsSearchGroup
      ids={["replay-onboarding", "show-tips", "show-helpers"]}
    >
      <View className="mt-8 px-5">
        <View className="bg-card border border-border/50 rounded-md overflow-hidden">
          <SettingsSearchItem id="replay-onboarding">
            <TouchableOpacity
              onPress={resetOnboarding}
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-5"
            >
              <View className="flex-1 pr-3">
                <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                  Replay Onboarding
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  Start the introduction again
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                  <Icon as={RotateCcw} className="text-primary" size={20} />
                </View>
                <Icon
                  as={ChevronRight}
                  className="text-muted-foreground/50"
                  size={18}
                />
              </View>
            </TouchableOpacity>
          </SettingsSearchItem>

          <SettingsSearchItem id="show-tips">
            <View className="flex-row items-center justify-between p-5 border-t border-border/10">
              <View className="flex-1 pr-3">
                <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                  Show tips
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  One short note on each screen, shown once
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                  <Icon as={Sparkles} className="text-primary" size={20} />
                </View>
                <Switch
                  checked={tipsEnabled}
                  onCheckedChange={setTipsEnabled}
                  accessibilityLabel="Show tips"
                />
              </View>
            </View>
          </SettingsSearchItem>

          <SettingsSearchItem id="show-helpers">
            <View className="flex-row items-center justify-between p-5 border-t border-border/10">
              <View className="flex-1 pr-3">
                <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                  Show helpers
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  Long press an icon button to see its label and help
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                  <Icon as={Hand} className="text-primary" size={20} />
                </View>
                <Switch
                  checked={helpersEnabled}
                  onCheckedChange={(value) =>
                    updateSettings({ helpersEnabled: value })
                  }
                  accessibilityLabel="Show helpers"
                />
              </View>
            </View>
          </SettingsSearchItem>
        </View>
      </View>
    </SettingsSearchGroup>
  );
};

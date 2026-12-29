import {
  ChevronRight,
  Hand,
  Info,
  RotateCcw,
  Sparkles,
} from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Switch } from "@/components/ui/Switch";
import { Text } from "@/components/ui/Text";
import { BackupManager } from "@/features/settings/components/BackupManager";
import { TmdbKeySettings } from "@/features/settings/components/TmdbKeySettings";
import type { useSettingsScreenState } from "@/features/settings/components/use-settings-screen-state";
import { router } from "@/lib/navigation";

interface SettingsScreenContentPart3Props {
  state: ReturnType<typeof useSettingsScreenState>;
}

export const SettingsScreenContentPart3 = ({
  state,
}: SettingsScreenContentPart3Props) => {
  const {
    helpersEnabled,
    resetOnboarding,
    setTipsEnabled,
    tipsEnabled,
    updateSettings,
  } = state;
  return (
    <>
      <View className="mt-8 px-5">
        <View className="bg-card border border-border/50 rounded-md overflow-hidden">
          <BackupManager />
        </View>
      </View>

      <View className="mt-8 px-5">
        <View className="bg-card border border-border/50 rounded-md overflow-hidden">
          <TmdbKeySettings />
        </View>
      </View>

      <View className="mt-8 px-5">
        <View className="bg-card border border-border/50 rounded-md overflow-hidden">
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
        </View>
      </View>

      <View className="mt-8 px-5">
        <View className="bg-card border border-border/50 rounded-md overflow-hidden">
          <TouchableOpacity
            onPress={() => router.push("/(tabs)/settings/about")}
            activeOpacity={0.7}
            className="flex-row items-center justify-between p-5"
          >
            <View className="flex-1 pr-3">
              <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                About
              </Text>
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                App info and developer
              </Text>
            </View>
            <View className="flex-row items-center gap-2">
              <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                <Icon as={Info} className="text-primary" size={20} />
              </View>
              <Icon
                as={ChevronRight}
                className="text-muted-foreground/50"
                size={18}
              />
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </>
  );
};

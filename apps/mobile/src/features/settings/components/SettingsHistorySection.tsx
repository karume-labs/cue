import { ChevronRight, History as HistoryIcon } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Switch } from "@/components/ui/Switch";
import { Text } from "@/components/ui/Text";
import {
  SettingsSearchGroup,
  SettingsSearchItem,
} from "@/features/settings/components/SettingsSearchProvider";
import type { useSettingsScreenState } from "@/features/settings/components/use-settings-screen-state";
import { router } from "@/lib/navigation";

interface SettingsHistorySectionProps {
  state: ReturnType<typeof useSettingsScreenState>;
}

export const SettingsHistorySection = ({
  state,
}: SettingsHistorySectionProps) => {
  const { updateSettings, watchHistoryCount, watchHistoryEnabled } = state;
  return (
    <SettingsSearchGroup ids={["save-watch-history", "watch-history"]}>
      <View className="mt-8 px-5">
        <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
          Watch History
        </Text>
        <View className="bg-card border border-border/50 rounded-md overflow-hidden">
          <SettingsSearchItem id="save-watch-history">
            <View className="flex-row items-center justify-between p-5">
              <View className="flex-1 pr-3">
                <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                  Save watch history
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  Keep what you watch and where you stopped. Off stops new
                  progress from being saved.
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                  <Icon as={HistoryIcon} className="text-primary" size={20} />
                </View>
                <Switch
                  checked={watchHistoryEnabled}
                  onCheckedChange={(value) =>
                    updateSettings({ watchHistoryEnabled: value })
                  }
                  accessibilityLabel="Save watch history"
                />
              </View>
            </View>
          </SettingsSearchItem>
          <SettingsSearchItem id="watch-history">
            <TouchableOpacity
              onPress={() => router.push("/history")}
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-5 border-t border-border/10"
            >
              <View className="flex-1 pr-3">
                <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                  Watch history
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  {watchHistoryCount === 0
                    ? "Nothing saved yet"
                    : `${watchHistoryCount} saved · browse, search and manage`}
                </Text>
              </View>
              <Icon
                as={ChevronRight}
                className="text-muted-foreground/50"
                size={18}
              />
            </TouchableOpacity>
          </SettingsSearchItem>
        </View>
      </View>
    </SettingsSearchGroup>
  );
};

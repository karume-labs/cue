import { ChevronDown, ChevronUp, Plane, Subtitles } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Switch } from "@/components/ui/Switch";
import { Text } from "@/components/ui/Text";
import { AdvancedSearchSettings } from "@/features/advanced-search/components/AdvancedSearchSettings";
import { SettingsPlayerChoices } from "@/features/settings/components/SettingsPlayerChoices";
import {
  SettingsSearchGroup,
  SettingsSearchItem,
} from "@/features/settings/components/SettingsSearchProvider";
import type { useSettingsScreenState } from "@/features/settings/components/use-settings-screen-state";

interface SettingsScreenContentPart4Props {
  state: ReturnType<typeof useSettingsScreenState>;
}

export const SettingsScreenContentPart4 = ({
  state,
}: SettingsScreenContentPart4Props) => {
  const { isOfflineMode, openSubtitlePrefs, setOfflineMode, subtitleOpen } =
    state;
  return (
    <SettingsSearchGroup
      ids={[
        "offline-mode",
        "subtitles",
        "advanced-search",
        "source-picking",
        "preferred-quality",
        "video-fit",
        "earlier-episodes",
      ]}
    >
      <View className="bg-card border border-border/50 rounded-md overflow-hidden">
        <SettingsSearchItem id="offline-mode">
          <View className="flex-row items-center justify-between p-5 border-b border-border/10">
            <View className="flex-1 pr-3">
              <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                Offline Mode
              </Text>
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                Only show downloaded movies
              </Text>
            </View>
            <View className="flex-row items-center gap-2">
              <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                <Icon as={Plane} className="text-primary" size={20} />
              </View>
              <Switch
                checked={isOfflineMode}
                onCheckedChange={setOfflineMode}
              />
            </View>
          </View>
        </SettingsSearchItem>

        <SettingsSearchItem id="subtitles">
          <TouchableOpacity
            onPress={openSubtitlePrefs}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Subtitle preferences"
            accessibilityState={{ expanded: subtitleOpen }}
            className="flex-row items-center justify-between p-5"
          >
            <View className="flex-1 pr-3">
              <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                Subtitle Preferences
              </Text>
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                Font size, color, and overlay
              </Text>
            </View>
            <View className="flex-row items-center gap-2">
              <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                <Icon as={Subtitles} className="text-primary" size={20} />
              </View>
              <Icon
                as={subtitleOpen ? ChevronDown : ChevronUp}
                className="text-muted-foreground/50"
                size={18}
              />
            </View>
          </TouchableOpacity>
        </SettingsSearchItem>

        <SettingsSearchItem id="advanced-search">
          <AdvancedSearchSettings />
        </SettingsSearchItem>

        <SettingsPlayerChoices state={state} />
      </View>
    </SettingsSearchGroup>
  );
};

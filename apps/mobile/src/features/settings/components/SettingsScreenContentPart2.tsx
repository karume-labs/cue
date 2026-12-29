import {
  ChevronRight,
  History as HistoryIcon,
  RotateCcw,
  Sparkles,
} from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Switch } from "@/components/ui/Switch";
import { Text } from "@/components/ui/Text";
import { ChoiceSetting } from "@/features/settings/components/ChoiceSetting";
import type { useSettingsScreenState } from "@/features/settings/components/use-settings-screen-state";
import { LEVELS } from "@/features/settings/components/use-settings-screen-state";
import { router } from "@/lib/navigation";

interface SettingsScreenContentPart2Props {
  state: ReturnType<typeof useSettingsScreenState>;
}

export const SettingsScreenContentPart2 = ({
  state,
}: SettingsScreenContentPart2Props) => {
  const {
    cuesLabel,
    cuesLevel,
    hiddenCues,
    resetHiddenCues,
    updateSettings,
    watchHistoryCount,
    watchHistoryEnabled,
  } = state;
  return (
    <>
      <View className="mt-8 px-5">
        <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
          Cues
        </Text>
        <View className="bg-card border border-border/50 rounded-md overflow-hidden">
          <ChoiceSetting
            icon={Sparkles}
            title="Cues"
            subtitle={`${cuesLabel} · Resets to Heavy every 30 days`}
            description="How often my handpicked titles take a slot in a row. Resets to Heavy every 30 days."
            value={cuesLevel}
            options={LEVELS}
            onChange={(next) => updateSettings({ cuesLevel: next })}
            accessibilityLabel="Cues"
          />
          <TouchableOpacity
            onPress={resetHiddenCues}
            activeOpacity={0.7}
            className="flex-row items-center justify-between p-5 border-t border-border/10"
          >
            <View>
              <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                Reset hidden Cues
              </Text>
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                {hiddenCues.length === 0
                  ? "No Cues hidden"
                  : `${hiddenCues.length} hidden. Tap to show them again.`}
              </Text>
            </View>
            <Icon
              as={RotateCcw}
              size={18}
              className="text-muted-foreground/60"
            />
          </TouchableOpacity>
        </View>
      </View>

      <View className="mt-8 px-5">
        <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
          Watch History
        </Text>
        <View className="bg-card border border-border/50 rounded-md overflow-hidden">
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
        </View>
      </View>
    </>
  );
};

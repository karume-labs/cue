import { RotateCcw, Sparkles } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { ChoiceSetting } from "@/features/settings/components/ChoiceSetting";
import {
  SettingsSearchGroup,
  SettingsSearchItem,
} from "@/features/settings/components/SettingsSearchProvider";
import type { useSettingsScreenState } from "@/features/settings/components/use-settings-screen-state";
import { LEVELS } from "@/features/settings/components/use-settings-screen-state";

interface SettingsCuesSectionProps {
  state: ReturnType<typeof useSettingsScreenState>;
}

export const SettingsCuesSection = ({ state }: SettingsCuesSectionProps) => {
  const { cuesLabel, cuesLevel, hiddenCues, resetHiddenCues, updateSettings } =
    state;
  return (
    <SettingsSearchGroup ids={["cues", "reset-hidden-cues"]}>
      <View className="mt-8 px-5">
        <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
          Cues
        </Text>
        <View className="bg-card border border-border/50 rounded-md overflow-hidden">
          <SettingsSearchItem id="cues">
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
          </SettingsSearchItem>
          <SettingsSearchItem id="reset-hidden-cues">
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
          </SettingsSearchItem>
        </View>
      </View>
    </SettingsSearchGroup>
  );
};

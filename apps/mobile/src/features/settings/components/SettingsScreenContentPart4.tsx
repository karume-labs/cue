import {
  ChevronDown,
  ChevronUp,
  Gauge,
  ListChecks,
  Maximize,
  Plane,
  Subtitles,
  Zap,
} from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Switch } from "@/components/ui/Switch";
import { Text } from "@/components/ui/Text";
import { AdvancedSearchSettings } from "@/features/advanced-search/components/AdvancedSearchSettings";
import { ChoiceSetting } from "@/features/settings/components/ChoiceSetting";
import { SOURCE_PICK_MODES } from "@/features/settings/components/source-pick-options";
import type { useSettingsScreenState } from "@/features/settings/components/use-settings-screen-state";
import {
  EARLIER_EPISODES,
  FITS,
  QUALITIES,
} from "@/features/settings/components/use-settings-screen-state";

interface SettingsScreenContentPart4Props {
  state: ReturnType<typeof useSettingsScreenState>;
}

export const SettingsScreenContentPart4 = ({
  state,
}: SettingsScreenContentPart4Props) => {
  const {
    earlierEpisodes,
    earlierEpisodesLabel,
    fitLabel,
    isOfflineMode,
    openSubtitlePrefs,
    playerFit,
    preferredQuality,
    setOfflineMode,
    sourcePickLabel,
    sourcePickMode,
    subtitleOpen,
    updateSettings,
  } = state;
  return (
    <View className="bg-card border border-border/50 rounded-md overflow-hidden">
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
          <Switch checked={isOfflineMode} onCheckedChange={setOfflineMode} />
        </View>
      </View>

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

      <AdvancedSearchSettings />

      <ChoiceSetting
        icon={Zap}
        title="Source picking"
        subtitle={`${sourcePickLabel} · Used by Play and Download`}
        description="Auto pick chooses the best healthy source for your internet speed. On show cards, Play resumes the current episode or starts S1E1. Choose manually opens the source list for the episode Cue chose."
        value={sourcePickMode}
        options={SOURCE_PICK_MODES}
        onChange={(next) => updateSettings({ sourcePickMode: next })}
        accessibilityLabel="Source picking"
        bordered
      />

      <ChoiceSetting
        icon={Gauge}
        title="Preferred quality"
        subtitle={`${preferredQuality} · Auto-selected for one-tap play`}
        description="Cue looks for this quality first when you tap Play or download. If it is not found, Cue picks the next best source."
        value={preferredQuality}
        options={QUALITIES}
        onChange={(next) => updateSettings({ preferredQuality: next })}
        accessibilityLabel="Preferred quality"
        bordered
      />

      <ChoiceSetting
        icon={Maximize}
        title="Video fit"
        subtitle={`${fitLabel} · Fit keeps the whole frame; fill crops the edges`}
        description="While a video plays, pinch the picture to switch between Fit and Fill. Cue remembers the choice for the next video."
        value={playerFit}
        options={FITS}
        onChange={(next) => updateSettings({ playerFit: next })}
        accessibilityLabel="Video fit"
        bordered
      />

      <ChoiceSetting
        icon={ListChecks}
        title="Earlier episodes"
        subtitle={`${earlierEpisodesLabel} · When an episode starts mid-show`}
        description="When you start an episode in the middle of a show, Cue can mark the earlier seasons and episodes as watched. Ask shows a sheet before the player opens; Always and Never skip the sheet."
        value={earlierEpisodes}
        options={EARLIER_EPISODES}
        onChange={(next) => updateSettings({ markPreviousEpisodes: next })}
        accessibilityLabel="Earlier episodes"
        bordered
      />
    </View>
  );
};

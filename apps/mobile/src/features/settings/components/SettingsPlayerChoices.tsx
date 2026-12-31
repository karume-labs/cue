import { Gauge, ListChecks, Maximize, Zap } from "lucide-react-native";
import { ChoiceSetting } from "@/features/settings/components/ChoiceSetting";
import { SettingsSearchItem } from "@/features/settings/components/SettingsSearchProvider";
import { SOURCE_PICK_MODES } from "@/features/settings/components/source-pick-options";
import { useEarlierPromptReturn } from "@/features/settings/components/use-earlier-prompt-return";
import type { useSettingsScreenState } from "@/features/settings/components/use-settings-screen-state";
import {
  EARLIER_EPISODES,
  FITS,
  QUALITIES,
} from "@/features/settings/components/use-settings-screen-state";

interface SettingsPlayerChoicesProps {
  state: ReturnType<typeof useSettingsScreenState>;
}

export const SettingsPlayerChoices = ({
  state,
}: SettingsPlayerChoicesProps) => {
  const {
    earlierEpisodes,
    earlierEpisodesLabel,
    fitLabel,
    playerFit,
    preferredQuality,
    sourcePickLabel,
    sourcePickMode,
    updateSettings,
  } = state;
  const { editingSettings, finishEarlierPrompt } = useEarlierPromptReturn();
  return (
    <>
      <SettingsSearchItem id="source-picking">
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
      </SettingsSearchItem>

      <SettingsSearchItem id="preferred-quality">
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
      </SettingsSearchItem>

      <SettingsSearchItem id="video-fit">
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
      </SettingsSearchItem>

      <SettingsSearchItem id="earlier-episodes">
        <ChoiceSetting
          icon={ListChecks}
          title="Earlier episodes"
          subtitle={`${earlierEpisodesLabel} · When an episode starts mid-show`}
          description="When you start an episode in the middle of a show, Cue can mark the earlier seasons and episodes as watched. Ask shows a sheet before the player opens; Always and Never skip the sheet."
          value={earlierEpisodes}
          options={EARLIER_EPISODES}
          autoOpen={editingSettings}
          onChange={(next) => {
            updateSettings({ markPreviousEpisodes: next });
            finishEarlierPrompt();
          }}
          accessibilityLabel="Earlier episodes"
          bordered
        />
      </SettingsSearchItem>
    </>
  );
};

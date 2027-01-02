import { View } from "react-native";
import { BackupManager } from "@/features/settings/components/BackupManager";
import { SettingsAboutSection } from "@/features/settings/components/SettingsAboutSection";
import { SettingsGeneralSection } from "@/features/settings/components/SettingsGeneralSection";
import { SettingsSearchGroup } from "@/features/settings/components/SettingsSearchProvider";
import { TmdbKeySettings } from "@/features/settings/components/TmdbKeySettings";
import type { useSettingsScreenState } from "@/features/settings/components/use-settings-screen-state";

interface SettingsScreenContentPart3Props {
  state: ReturnType<typeof useSettingsScreenState>;
  tmdbFlashKey?: number;
  onTmdbKeyLayout?: (y: number) => void;
  onTmdbKeyFlashEnd?: () => void;
}

export const SettingsScreenContentPart3 = ({
  state,
  tmdbFlashKey,
  onTmdbKeyLayout,
  onTmdbKeyFlashEnd,
}: SettingsScreenContentPart3Props) => (
  <>
    <SettingsSearchGroup ids={["backup-restore"]}>
      <View className="mt-8 px-5">
        <View className="bg-card border border-border/50 rounded-md overflow-hidden">
          <BackupManager />
        </View>
      </View>
    </SettingsSearchGroup>

    <SettingsSearchGroup ids={["tmdb-key"]}>
      <View
        className="mt-8 px-5"
        onLayout={(event) => onTmdbKeyLayout?.(event.nativeEvent.layout.y)}
      >
        <View className="bg-card border border-border/50 rounded-md overflow-hidden">
          <TmdbKeySettings
            highlighted={Boolean(tmdbFlashKey)}
            flashKey={tmdbFlashKey}
            onFlashEnd={onTmdbKeyFlashEnd}
          />
        </View>
      </View>
    </SettingsSearchGroup>

    <SettingsGeneralSection state={state} />
    <SettingsAboutSection />
  </>
);

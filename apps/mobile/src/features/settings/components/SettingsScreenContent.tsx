import { Moon, Sun } from "lucide-react-native";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Uniwind } from "uniwind";
import { Text } from "@/components/ui/Text";
import { ChoiceSetting } from "@/features/settings/components/ChoiceSetting";
import { DownloadStorage } from "@/features/settings/components/DownloadStorage";
import { SettingsScreenContentPart2 } from "@/features/settings/components/SettingsScreenContentPart2";
import { SettingsScreenContentPart3 } from "@/features/settings/components/SettingsScreenContentPart3";
import { SettingsScreenContentPart4 } from "@/features/settings/components/SettingsScreenContentPart4";
import { SourcesManager } from "@/features/settings/components/SourcesManager";
import { StorageManager } from "@/features/settings/components/StorageManager";
import { SubtitlePreferencesSheet } from "@/features/settings/components/SubtitlePreferencesSheet";
import type { useSettingsScreenState } from "@/features/settings/components/use-settings-screen-state";
import { THEMES } from "@/features/settings/components/use-settings-screen-state";
import { tabContentBottom } from "@/lib/constants";
import { MAX_CONTENT_WIDTH } from "@/lib/responsive";
import { markThemeTap } from "@/lib/theme-timing";

interface SettingsScreenContentProps {
  state: ReturnType<typeof useSettingsScreenState>;
}

export const SettingsScreenContent = ({
  state,
}: SettingsScreenContentProps) => {
  const {
    insets,
    setSubtitleOpen,
    sideRail,
    subtitleSheetRef,
    tabScroll,
    theme,
    themeLabel,
    updateSettings,
  } = state;
  return (
    <SafeAreaView edges={["left", "right"]} className="flex-1 bg-background">
      <ScrollView
        {...tabScroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          width: "100%",
          maxWidth: MAX_CONTENT_WIDTH,
          alignSelf: "center",
          paddingBottom: tabContentBottom(insets.bottom, sideRail),
        }}
      >
        <View className="mt-2 px-5">
          <SettingsScreenContentPart4 state={state} />
        </View>

        <View className="mt-8 px-5">
          <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
            Appearance
          </Text>
          <View className="bg-card border border-border/50 rounded-md overflow-hidden">
            <ChoiceSetting
              icon={theme === "light" ? Sun : Moon}
              title="Theme"
              subtitle={`${themeLabel} · The player stays dark in both themes`}
              description="Choose the colors for Cue. The player and its sheets stay dark in both themes."
              value={theme}
              options={THEMES}
              onChange={(next) => {
                // Switch the styles first, then the store, so both land in
                // one render and one paint. Applying the theme after the
                // render made the whole tree render twice, and the second
                // pass is what held the colours back for about a second.
                markThemeTap();
                Uniwind.setTheme(next);
                updateSettings({ theme: next });
              }}
              accessibilityLabel="Theme"
            />
          </View>
        </View>

        <SettingsScreenContentPart2 state={state} />

        <View className="mt-8 px-5">
          <View className="bg-card border border-border/50 rounded-md overflow-hidden">
            <StorageManager />
          </View>
        </View>

        <View className="mt-8 px-5">
          <View className="bg-card border border-border/50 rounded-md overflow-hidden">
            <DownloadStorage />
          </View>
        </View>

        <SettingsScreenContentPart3 state={state} />

        {/* Extra files and media servers are optional. Cue already has its own
            sources, so this stays at the bottom of Settings. */}
        <View className="mt-8 px-5">
          <View className="bg-card border border-border/50 rounded-md overflow-hidden">
            <SourcesManager />
          </View>
        </View>
      </ScrollView>

      <SubtitlePreferencesSheet
        ref={subtitleSheetRef}
        onOpenChange={setSubtitleOpen}
      />
    </SafeAreaView>
  );
};

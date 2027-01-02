import { Moon, Sun, SunMoon } from "lucide-react-native";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "@/components/ui/Text";
import { ChoiceSetting } from "@/features/settings/components/ChoiceSetting";
import { DownloadStorage } from "@/features/settings/components/DownloadStorage";
import { SettingsScreenContentPart2 } from "@/features/settings/components/SettingsScreenContentPart2";
import { SettingsScreenContentPart3 } from "@/features/settings/components/SettingsScreenContentPart3";
import { SettingsScreenContentPart4 } from "@/features/settings/components/SettingsScreenContentPart4";
import { SettingsSearchBar } from "@/features/settings/components/SettingsSearchBar";
import { SettingsSearchEmpty } from "@/features/settings/components/SettingsSearchEmpty";
import {
  SettingsSearchGroup,
  SettingsSearchProvider,
} from "@/features/settings/components/SettingsSearchProvider";
import { SourcesManager } from "@/features/settings/components/SourcesManager";
import { StorageManager } from "@/features/settings/components/StorageManager";
import { SubtitlePreferencesSheet } from "@/features/settings/components/SubtitlePreferencesSheet";
import { useSettingsReveal } from "@/features/settings/components/use-settings-reveal";
import type { useSettingsScreenState } from "@/features/settings/components/use-settings-screen-state";
import { THEMES } from "@/features/settings/components/use-settings-screen-state";
import { applyAppTheme } from "@/lib/app-theme";
import { tabContentBottom } from "@/lib/constants";
import { MAX_CONTENT_WIDTH } from "@/lib/responsive";

interface SettingsScreenContentProps {
  state: ReturnType<typeof useSettingsScreenState>;
}

export const SettingsScreenContent = ({
  state,
}: SettingsScreenContentProps) => {
  const {
    insets,
    search,
    setSubtitleOpen,
    sideRail,
    subtitleSheetRef,
    tabScroll,
    theme,
    themeLabel,
    updateSettings,
  } = state;
  const tmdbReveal = useSettingsReveal(search.setQuery);
  return (
    <SettingsSearchProvider active={search.active} ids={search.matchedIds}>
      <SafeAreaView edges={["left", "right"]} style={{ flex: 1 }}>
        <View
          className="w-full self-center"
          style={{ maxWidth: MAX_CONTENT_WIDTH }}
        >
          <SettingsSearchBar search={search} />
        </View>
        <ScrollView
          ref={tmdbReveal.scrollRef}
          {...tabScroll}
          contentContainerStyle={{
            width: "100%",
            maxWidth: MAX_CONTENT_WIDTH,
            alignSelf: "center",
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <SettingsSearchEmpty search={search} />

          <View className="mt-2 px-5">
            <SettingsScreenContentPart4 state={state} />
          </View>

          <SettingsSearchGroup ids={["theme"]}>
            <View className="mt-8 px-5">
              <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
                Appearance
              </Text>
              <View className="bg-card border border-border/50 rounded-md overflow-hidden">
                <ChoiceSetting
                  icon={
                    theme === "device"
                      ? SunMoon
                      : theme === "light"
                        ? Sun
                        : Moon
                  }
                  title="Theme"
                  subtitle={`${themeLabel} · The player stays dark in every theme`}
                  description="Choose the colors for Cue. Device follows your phone's light or dark mode. The player and its sheets stay dark in every theme."
                  value={theme}
                  options={THEMES}
                  onChange={(next) => {
                    // Switch the styles first, then the store, so both land in
                    // one render and one paint. Applying the theme after the
                    // render made the whole tree render twice, and the second
                    // pass is what held the colours back for about a second.
                    applyAppTheme(next);
                    updateSettings({ theme: next });
                  }}
                  accessibilityLabel="Theme"
                />
              </View>
            </View>
          </SettingsSearchGroup>

          <SettingsScreenContentPart2 state={state} />

          <SettingsSearchGroup ids={["storage"]}>
            <View className="mt-8 px-5">
              <View className="bg-card border border-border/50 rounded-md overflow-hidden">
                <StorageManager />
              </View>
            </View>
          </SettingsSearchGroup>

          <SettingsSearchGroup ids={["cue-folder"]}>
            <View className="mt-8 px-5">
              <View className="bg-card border border-border/50 rounded-md overflow-hidden">
                <DownloadStorage />
              </View>
            </View>
          </SettingsSearchGroup>

          <SettingsScreenContentPart3
            state={state}
            tmdbFlashKey={tmdbReveal.flashKey}
            onTmdbKeyLayout={tmdbReveal.onTmdbKeyLayout}
            onTmdbKeyFlashEnd={tmdbReveal.onTmdbKeyFlashEnd}
          />

          {/* Extra files and media servers are optional. Cue already has its own
              sources, so this stays at the bottom of Settings. */}
          <SettingsSearchGroup ids={["own-files-servers"]}>
            <View className="mt-8 px-5">
              <View className="bg-card border border-border/50 rounded-md overflow-hidden">
                <SourcesManager />
              </View>
            </View>
          </SettingsSearchGroup>
          <View style={{ height: tabContentBottom(insets.bottom, sideRail) }} />
        </ScrollView>

        <SubtitlePreferencesSheet
          ref={subtitleSheetRef}
          onOpenChange={setSubtitleOpen}
        />
      </SafeAreaView>
    </SettingsSearchProvider>
  );
};

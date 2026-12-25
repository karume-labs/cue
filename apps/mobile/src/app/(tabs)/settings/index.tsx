import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { router } from "expo-router";
import {
  BookOpen,
  ChevronRight,
  Gauge,
  History as HistoryIcon,
  Info,
  Maximize,
  Moon,
  Plane,
  RotateCcw,
  Sparkles,
  Star,
  Subtitles,
  Sun,
} from "lucide-react-native";
import { useRef } from "react";
import { Linking, ScrollView, TouchableOpacity, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Uniwind } from "uniwind";
import { Icon } from "@/components/ui/icon";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import AdvancedSearchSettings from "@/features/advanced-search/components/AdvancedSearchSettings";
import BackupManager from "@/features/settings/components/BackupManager";
import DownloadStorage from "@/features/settings/components/DownloadStorage";
import SourcesManager from "@/features/settings/components/SourcesManager";
import StorageManager from "@/features/settings/components/StorageManager";
import SubtitlePreferencesSheet from "@/features/settings/components/SubtitlePreferencesSheet";
import TmdbKeySettings from "@/features/settings/components/TmdbKeySettings";
import { useSettings } from "@/features/settings/contexts/SettingsContext";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { STAR_GUIDE_URL, tabBarSpace } from "@/lib/constants";
import { MAX_CONTENT_WIDTH } from "@/lib/responsive";
import { useTabBarScroll } from "@/lib/tabBarScroll";
import { markThemeTap } from "@/lib/themeTiming";
import { useOnboardingStore } from "@/stores/onboardingStore";

const QUALITIES = ["2160p", "1080p", "720p", "480p"];
// Global player fit. Same choice as the button in the player top bar.
const LEVELS = [
  { value: "off", label: "Off" },
  { value: "light", label: "Light" },
  { value: "standard", label: "Standard" },
  { value: "heavy", label: "Heavy" },
] as const;

const FITS = [
  { value: "fit", label: "Fit" },
  { value: "fill", label: "Fill" },
] as const;

const THEMES = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
] as const;

const SettingsScreen = () => {
  const { isOfflineMode, setOfflineMode } = useSettings();
  const { resetOnboarding, tipsEnabled, setTipsEnabled } = useOnboardingStore();
  const settings = useAppStore((state) => state.settings);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const subtitleSheetRef = useRef<BottomSheetModal>(null);
  const insets = useSafeAreaInsets();
  const tabScroll = useTabBarScroll();
  const preferredQuality = settings.preferredQuality ?? "720p";
  const playerFit = settings.playerFit ?? "fit";
  const cuesLevel = settings.cuesLevel ?? "standard";
  const theme = settings.theme ?? "dark";
  const hiddenCues = useAppStore((state) => state.hiddenCues);
  const resetHiddenCues = useAppStore((state) => state.resetHiddenCues);
  const watchHistoryCount = useAppStore(
    (state) => Object.keys(state.watchHistory).length,
  );
  const watchHistoryEnabled = settings.watchHistoryEnabled !== false;
  const repoStarred = useAppStore((state) => state.repoStarred);

  const openSubtitlePrefs = () => {
    subtitleSheetRef.current?.present();
  };

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-background">
      <ScrollView
        {...tabScroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          width: "100%",
          maxWidth: MAX_CONTENT_WIDTH,
          alignSelf: "center",
          paddingBottom: tabBarSpace(insets.bottom),
        }}
      >
        <View className="mt-2 px-5">
          <View className="bg-card border border-border/50 rounded-md overflow-hidden">
            <View className="flex-row items-center justify-between p-5 border-b border-border/10">
              <View className="flex-row items-center gap-4">
                <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                  <Icon as={Plane} className="text-primary" size={20} />
                </View>
                <View>
                  <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                    Offline Mode
                  </Text>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    Only show downloaded movies
                  </Text>
                </View>
              </View>
              <Switch
                checked={isOfflineMode}
                onCheckedChange={setOfflineMode}
              />
            </View>

            <TouchableOpacity
              onPress={openSubtitlePrefs}
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-5"
            >
              <View className="flex-row items-center gap-4">
                <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                  <Icon as={Subtitles} className="text-primary" size={20} />
                </View>
                <View>
                  <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                    Subtitle Preferences
                  </Text>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    Font size, color, and overlay
                  </Text>
                </View>
              </View>
              <Icon
                as={ChevronRight}
                className="text-muted-foreground/50"
                size={18}
              />
            </TouchableOpacity>

            <View className="p-5 border-t border-border/10">
              <AdvancedSearchSettings />
            </View>

            <View className="p-5 border-t border-border/10 gap-3">
              <View className="flex-row items-center gap-4">
                <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                  <Icon as={Gauge} className="text-primary" size={20} />
                </View>
                <View>
                  <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                    Preferred quality
                  </Text>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    Auto-selected for one-tap play
                  </Text>
                </View>
              </View>
              <View className="flex-row flex-wrap gap-1.5 ml-14">
                {QUALITIES.map((quality) => {
                  const selected = preferredQuality === quality;
                  return (
                    <TouchableOpacity
                      key={quality}
                      onPress={() =>
                        updateSettings({ preferredQuality: quality })
                      }
                      activeOpacity={0.7}
                      className={`min-h-9 items-center justify-center rounded-xs px-3.5 border ${selected ? "bg-primary border-primary" : "bg-muted/50 border-border/60"}`}
                    >
                      <Text
                        className={`text-[13px] leading-[18px] font-bold ${selected ? "text-primary-foreground" : "text-muted-foreground"}`}
                      >
                        {quality}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View className="p-5 border-t border-border/10 gap-3">
              <View className="flex-row items-center gap-4">
                <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                  <Icon as={Maximize} className="text-primary" size={20} />
                </View>
                <View>
                  <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                    Video fit
                  </Text>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    Fit keeps the whole frame, fill crops the edges. While a
                    video plays, pinch the picture to switch between them.
                  </Text>
                </View>
              </View>
              <View className="flex-row flex-wrap gap-1.5 ml-14">
                {FITS.map((option) => {
                  const selected = playerFit === option.value;
                  return (
                    <TouchableOpacity
                      key={option.value}
                      onPress={() =>
                        updateSettings({ playerFit: option.value })
                      }
                      activeOpacity={0.7}
                      className={`min-h-9 items-center justify-center rounded-xs px-3.5 border ${selected ? "bg-primary border-primary" : "bg-muted/50 border-border/60"}`}
                    >
                      <Text
                        className={`text-[13px] leading-[18px] font-bold ${selected ? "text-primary-foreground" : "text-muted-foreground"}`}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        </View>

        <View className="mt-8 px-5">
          <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
            Appearance
          </Text>
          <View className="bg-card border border-border/50 rounded-md">
            <View className="p-5 gap-3">
              <View className="flex-row items-center gap-4">
                <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                  <Icon
                    as={theme === "light" ? Sun : Moon}
                    className="text-primary"
                    size={20}
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                    Theme
                  </Text>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    The player stays dark in both themes
                  </Text>
                </View>
              </View>
              <View className="flex-row flex-wrap gap-1.5 ml-14">
                {THEMES.map((option) => {
                  const selected = theme === option.value;
                  return (
                    <TouchableOpacity
                      key={option.value}
                      onPress={() => {
                        // Switch the styles first, then the store, so both land in
                        // one render and one paint. Applying the theme after the
                        // render made the whole tree render twice, and the second
                        // pass is what held the colours back for about a second.
                        markThemeTap();
                        const _start = Date.now();
                        Uniwind.setTheme(option.value);
                        updateSettings({ theme: option.value });
                      }}
                      accessibilityLabel={`Theme ${option.label}`}
                      activeOpacity={0.7}
                      className={`min-h-9 items-center justify-center rounded-xs px-3.5 border ${selected ? "bg-primary border-primary" : "bg-muted/50 border-border/60"}`}
                    >
                      <Text
                        className={`text-[13px] leading-[18px] font-bold ${selected ? "text-primary-foreground" : "text-muted-foreground"}`}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        </View>

        <View className="mt-8 px-5">
          <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
            Cues
          </Text>
          <View className="bg-card border border-border/50 rounded-md overflow-hidden">
            <View className="p-5 gap-3">
              <View className="flex-row items-center gap-4">
                <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                  <Icon as={Sparkles} className="text-primary" size={20} />
                </View>
                <View className="flex-1">
                  <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                    Cues
                  </Text>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    How often my handpicked titles take a slot in a row. Resets
                    to Heavy every 30 days.
                  </Text>
                </View>
              </View>
              <View className="flex-row flex-wrap gap-1.5 ml-14">
                {LEVELS.map((level) => {
                  const selected = cuesLevel === level.value;
                  return (
                    <TouchableOpacity
                      key={level.value}
                      onPress={() => updateSettings({ cuesLevel: level.value })}
                      accessibilityLabel={`Cues ${level.label}`}
                      activeOpacity={0.7}
                      className={`min-h-9 items-center justify-center rounded-xs px-3.5 border ${selected ? "bg-primary border-primary" : "bg-muted/50 border-border/60"}`}
                    >
                      <Text
                        className={`text-[13px] leading-[18px] font-bold ${selected ? "text-primary-foreground" : "text-muted-foreground"}`}
                      >
                        {level.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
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
            Support Cue
          </Text>
          <View className="bg-card border border-border/50 rounded-md overflow-hidden">
            <View className="flex-row items-center justify-between p-5">
              <View className="flex-row items-center gap-4 flex-1 pr-3">
                <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                  <Icon as={Star} className="text-primary" size={20} />
                </View>
                <View className="flex-1">
                  <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                    Star Cue reminder
                  </Text>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    {repoStarred
                      ? "You starred Cue. Thank you for supporting the project."
                      : "Shows a card on Home until you star the GitHub repo. Stars help others find Cue."}
                  </Text>
                </View>
              </View>
              <Switch
                checked={settings.starNudgeEnabled !== false}
                onCheckedChange={(value) =>
                  updateSettings({ starNudgeEnabled: value })
                }
                accessibilityLabel="Star Cue reminder"
              />
            </View>
            <TouchableOpacity
              onPress={() => {
                Linking.openURL(STAR_GUIDE_URL).catch(() => {});
              }}
              activeOpacity={0.7}
              accessibilityRole="link"
              accessibilityLabel="How to star Cue"
              className="flex-row items-center justify-between p-5 border-t border-border/10"
            >
              <View className="flex-row items-center gap-4 flex-1 pr-3">
                <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                  <Icon as={BookOpen} className="text-primary" size={20} />
                </View>
                <View className="flex-1">
                  <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                    How to star Cue
                  </Text>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    Guide with screenshots and a video
                  </Text>
                </View>
              </View>
              <Icon
                as={ChevronRight}
                className="text-muted-foreground/50"
                size={18}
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
              <View className="flex-row items-center gap-4 flex-1 pr-3">
                <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                  <Icon as={HistoryIcon} className="text-primary" size={20} />
                </View>
                <View className="flex-1">
                  <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                    Save watch history
                  </Text>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    Keep what you watch and where you stopped. Off stops new
                    progress from being saved.
                  </Text>
                </View>
              </View>
              <Switch
                checked={watchHistoryEnabled}
                onCheckedChange={(value) =>
                  updateSettings({ watchHistoryEnabled: value })
                }
                accessibilityLabel="Save watch history"
              />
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

        <View className="mt-8 px-5">
          <View className="bg-card border border-border/50 rounded-md">
            <SourcesManager />
          </View>
        </View>

        <View className="mt-8 px-5">
          <StorageManager />
        </View>

        <View className="mt-8 px-5">
          <View className="bg-card border border-border/50 rounded-md">
            <DownloadStorage />
          </View>
        </View>

        <View className="mt-8 px-5">
          <View className="bg-card border border-border/50 rounded-md">
            <BackupManager />
          </View>
        </View>

        <View className="mt-8 px-5">
          <View className="bg-card border border-border/50 rounded-md">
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
              <View className="flex-row items-center gap-4">
                <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                  <Icon as={RotateCcw} className="text-primary" size={20} />
                </View>
                <View>
                  <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                    Replay Onboarding
                  </Text>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    Start the introduction again
                  </Text>
                </View>
              </View>
              <Icon
                as={ChevronRight}
                className="text-muted-foreground/50"
                size={18}
              />
            </TouchableOpacity>

            <View className="flex-row items-center justify-between p-5 border-t border-border/10">
              <View className="flex-row items-center gap-4 flex-1 pr-3">
                <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                  <Icon as={Sparkles} className="text-primary" size={20} />
                </View>
                <View className="flex-1">
                  <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                    Show tips
                  </Text>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    One short note on each screen, shown once
                  </Text>
                </View>
              </View>
              <Switch
                checked={tipsEnabled}
                onCheckedChange={setTipsEnabled}
                accessibilityLabel="Show tips"
              />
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
              <View className="flex-row items-center gap-4">
                <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                  <Icon as={Info} className="text-primary" size={20} />
                </View>
                <View>
                  <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                    About
                  </Text>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    App info and developer
                  </Text>
                </View>
              </View>
              <Icon
                as={ChevronRight}
                className="text-muted-foreground/50"
                size={18}
              />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <SubtitlePreferencesSheet ref={subtitleSheetRef} />
    </SafeAreaView>
  );
};

export default SettingsScreen;

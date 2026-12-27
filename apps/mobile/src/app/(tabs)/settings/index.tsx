import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Gauge,
  History as HistoryIcon,
  Info,
  Maximize,
  Moon,
  Plane,
  RotateCcw,
  Sparkles,
  Subtitles,
  Sun,
} from "lucide-react-native";
import { useRef, useState } from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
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
import ChoiceSetting from "@/features/settings/components/ChoiceSetting";
import DownloadStorage from "@/features/settings/components/DownloadStorage";
import SourcesManager from "@/features/settings/components/SourcesManager";
import StorageManager from "@/features/settings/components/StorageManager";
import SubtitlePreferencesSheet from "@/features/settings/components/SubtitlePreferencesSheet";
import TmdbKeySettings from "@/features/settings/components/TmdbKeySettings";
import { useSettings } from "@/features/settings/contexts/SettingsContext";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { tabBarSpace } from "@/lib/constants";
import { router } from "@/lib/navigation";
import { MAX_CONTENT_WIDTH } from "@/lib/responsive";
import { useTabBarScroll } from "@/lib/tabBarScroll";
import { markThemeTap } from "@/lib/themeTiming";
import { useOnboardingStore } from "@/stores/onboardingStore";

const QUALITIES = [
  { value: "2160p", label: "2160p" },
  { value: "1080p", label: "1080p" },
  { value: "720p", label: "720p" },
  { value: "480p", label: "480p" },
] as const;
// Global player fit. Same choice as the button in the player top bar.
const LEVELS = [
  { value: "off", label: "Off" },
  { value: "light", label: "Light" },
  { value: "standard", label: "Standard" },
  { value: "heavy", label: "Heavy" },
] as const;

const FITS = [
  {
    value: "fit",
    label: "Fit",
    hint: "Keeps the whole frame and adds black bars when the video has a different shape.",
  },
  {
    value: "fill",
    label: "Fill",
    hint: "Crops the edges so the picture fills the screen.",
  },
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
  const [subtitleOpen, setSubtitleOpen] = useState(false);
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
  const fitLabel =
    FITS.find((option) => option.value === playerFit)?.label ?? "Fit";
  const cuesLabel =
    LEVELS.find((option) => option.value === cuesLevel)?.label ?? "Standard";
  const themeLabel =
    THEMES.find((option) => option.value === theme)?.label ?? "Dark";

  const openSubtitlePrefs = () => {
    setSubtitleOpen(true);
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
              accessibilityRole="button"
              accessibilityLabel="Subtitle preferences"
              accessibilityState={{ expanded: subtitleOpen }}
              className="flex-row items-center justify-between p-5"
            >
              <View className="flex-row items-center gap-4 flex-1 pr-3">
                <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                  <Icon as={Subtitles} className="text-primary" size={20} />
                </View>
                <View className="flex-1">
                  <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                    Subtitle Preferences
                  </Text>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    Font size, color, and overlay
                  </Text>
                </View>
              </View>
              <Icon
                as={subtitleOpen ? ChevronDown : ChevronUp}
                className="text-muted-foreground/50"
                size={18}
              />
            </TouchableOpacity>

            <AdvancedSearchSettings />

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
          </View>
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
          <View className="bg-card border border-border/50 rounded-md overflow-hidden">
            <StorageManager />
          </View>
        </View>

        <View className="mt-8 px-5">
          <View className="bg-card border border-border/50 rounded-md overflow-hidden">
            <DownloadStorage />
          </View>
        </View>

        <View className="mt-8 px-5">
          <View className="bg-card border border-border/50 rounded-md overflow-hidden">
            <BackupManager />
          </View>
        </View>

        <View className="mt-8 px-5">
          <View className="bg-card border border-border/50 rounded-md overflow-hidden">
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

export default SettingsScreen;

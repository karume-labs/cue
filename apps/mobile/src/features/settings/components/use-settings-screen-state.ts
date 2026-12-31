import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useRef, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SOURCE_PICK_MODES } from "@/features/settings/components/source-pick-options";
import { useSettings } from "@/features/settings/contexts/SettingsProvider";
import { useSettingsSearch } from "@/features/settings/search/use-settings-search";
import type { SourcePickMode } from "@/features/shared/store/types";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { useResponsive } from "@/lib/responsive";
import { useTabBarScroll } from "@/lib/tab-bar-scroll";
import { useOnboardingStore } from "@/stores/onboarding-store";

export const QUALITIES = [
  { value: "2160p", label: "2160p" },
  { value: "1080p", label: "1080p" },
  { value: "720p", label: "720p" },
  { value: "480p", label: "480p" },
] as const;

// Global player fit. Same choice as the button in the player top bar.
export const LEVELS = [
  { value: "off", label: "Off" },
  { value: "light", label: "Light" },
  { value: "standard", label: "Standard" },
  { value: "heavy", label: "Heavy" },
] as const;

export const FITS = [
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

export const THEMES = [
  {
    value: "device",
    label: "Device",
    hint: "Follows your phone's light or dark setting.",
  },
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
] as const;

// What happens to earlier episodes when one starts mid-show.
export const EARLIER_EPISODES = [
  {
    value: "ask",
    label: "Ask me",
    hint: "Show a small sheet before the player opens, every time.",
  },
  {
    value: "always",
    label: "Always mark",
    hint: "Mark earlier seasons and episodes as watched without asking.",
  },
  {
    value: "never",
    label: "Never mark",
    hint: "Leave earlier episodes as they are and go straight to the player.",
  },
] as const;

export const useSettingsScreenState = () => {
  const { isOfflineMode, setOfflineMode } = useSettings();
  const { resetOnboarding, tipsEnabled, setTipsEnabled } = useOnboardingStore();
  const settings = useAppStore((state) => state.settings);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const subtitleSheetRef = useRef<BottomSheetModal>(null);
  const insets = useSafeAreaInsets();
  const { sideRail } = useResponsive();
  const tabScroll = useTabBarScroll();
  const search = useSettingsSearch();
  const [subtitleOpen, setSubtitleOpen] = useState(false);
  const preferredQuality = settings.preferredQuality ?? "720p";
  const playerFit = settings.playerFit ?? "fit";
  const cuesLevel = settings.cuesLevel ?? "standard";
  const theme = settings.theme ?? "device";
  const earlierEpisodes = settings.markPreviousEpisodes ?? "ask";
  const helpersEnabled = settings.helpersEnabled !== false;
  const sourcePickMode: SourcePickMode =
    settings.sourcePickMode === "manual" ? "manual" : "auto";
  const earlierEpisodesLabel =
    EARLIER_EPISODES.find((option) => option.value === earlierEpisodes)
      ?.label ?? "Ask me";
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
    THEMES.find((option) => option.value === theme)?.label ?? "Device";
  const sourcePickLabel =
    SOURCE_PICK_MODES.find((option) => option.value === sourcePickMode)
      ?.label ?? "Auto pick";

  const openSubtitlePrefs = () => {
    setSubtitleOpen(true);
    subtitleSheetRef.current?.present();
  };

  // The stack header already clears the status bar, so the top edge is left
  // out here to avoid a second status bar gap under the header.
  return {
    cuesLabel,
    cuesLevel,
    earlierEpisodes,
    earlierEpisodesLabel,
    fitLabel,
    helpersEnabled,
    hiddenCues,
    insets,
    isOfflineMode,
    openSubtitlePrefs,
    playerFit,
    preferredQuality,
    resetHiddenCues,
    resetOnboarding,
    search,
    setOfflineMode,
    setSubtitleOpen,
    setTipsEnabled,
    sideRail,
    sourcePickLabel,
    sourcePickMode,
    subtitleOpen,
    subtitleSheetRef,
    tabScroll,
    theme,
    themeLabel,
    tipsEnabled,
    updateSettings,
    watchHistoryCount,
    watchHistoryEnabled,
  };
};

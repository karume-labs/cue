import { useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { currentVersion } from "@/features/updates/manifest";
import { useUpdatesStore } from "@/features/updates/store";
import { useThemeColors } from "@/lib/use-theme-colors";

export const useAboutScreenState = () => {
  // The last card clears the phone's navigation bar.
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { version, versionCode } = currentVersion();
  const [checking, setChecking] = useState(false);
  const settings = useAppStore((state) => state.settings);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const repoStarred = useAppStore((state) => state.repoStarred);
  const phase = useUpdatesStore((state) => state.phase);
  const manifest = useUpdatesStore((state) => state.manifest);
  const remoteSize = useUpdatesStore((state) => state.remoteSize);
  const progress = useUpdatesStore((state) => state.progress);
  const speed = useUpdatesStore((state) => state.speed);
  const updateError = useUpdatesStore((state) => state.error);
  return {
    checking,
    colors,
    insets,
    manifest,
    phase,
    progress,
    remoteSize,
    repoStarred,
    setChecking,
    settings,
    speed,
    updateError,
    updateSettings,
    version,
    versionCode,
  };
};

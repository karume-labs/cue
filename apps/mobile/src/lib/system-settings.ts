import { Linking, Platform } from "react-native";
import { APP_PACKAGE } from "@/lib/constants";

type IntentLauncherModule = typeof import("expo-intent-launcher");

const loadIntentLauncher = (): IntentLauncherModule | null => {
  try {
    return require("expo-intent-launcher");
  } catch {
    return null;
  }
};

/** Opens this app's page in the phone settings. */
export const openAppSettings = (): void => {
  Linking.openSettings().catch(() => {});
};

const openAndroidSettingsPage = (action: string): void => {
  if (Platform.OS !== "android") {
    openAppSettings();
    return;
  }
  const launcher = loadIntentLauncher();
  if (!launcher) {
    openAppSettings();
    return;
  }
  launcher
    .startActivityAsync(action, { data: `package:${APP_PACKAGE}` })
    .catch(() => openAppSettings());
};

/** Opens the "Modify system settings" page for Cue. */
export const openWriteSettingsPage = (): void => {
  openAndroidSettingsPage("android.settings.action.MANAGE_WRITE_SETTINGS");
};

/** Opens the "Install unknown apps" page for Cue. */
export const openInstallAppsPage = (): void => {
  openAndroidSettingsPage("android.settings.MANAGE_UNKNOWN_APP_SOURCES");
};

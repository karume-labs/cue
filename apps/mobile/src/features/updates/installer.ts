import * as IntentLauncher from "expo-intent-launcher";
import { contentUriFor } from "./downloader";

// Android installs an APK only from a content:// address, and only when the app
// holds the "install unknown apps" right. The two calls below cover both steps:
// the settings screen when the right is missing, and the installer itself.
const INSTALL_ACTION = "android.intent.action.VIEW";
const APK_MIME = "application/vnd.android.package-archive";
const INSTALL_SETTINGS_ACTION = "android.settings.MANAGE_UNKNOWN_APP_SOURCES";

export const openInstallSettings = async (
  packageName: string,
): Promise<void> => {
  try {
    await IntentLauncher.startActivityAsync(INSTALL_SETTINGS_ACTION, {
      data: `package:${packageName}`,
    });
  } catch {
    // Some builds have no per-app page; the app list is the next best place.
    await IntentLauncher.startActivityAsync(
      "android.settings.APPLICATION_SETTINGS",
    ).catch(() => {});
  }
};

/** Opens the Android installer on the downloaded file. */
export const runInstaller = async (path: string): Promise<void> => {
  const uri = await contentUriFor(path);
  await IntentLauncher.startActivityAsync(INSTALL_ACTION, {
    data: uri,
    type: APK_MIME,
    // FLAG_GRANT_READ_URI_PERMISSION: the installer is a different process and
    // may not read the app cache without this.
    flags: 1,
  });
};

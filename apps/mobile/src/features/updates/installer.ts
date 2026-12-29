import { contentUriFor } from "@/features/updates/downloader";

// Android installs an APK only from a content:// address, and only when the app
// holds the "install unknown apps" right. That right belongs to onboarding, so
// this only opens the installer; it never opens a settings page.
const INSTALL_ACTION = "android.intent.action.VIEW";
const APK_MIME = "application/vnd.android.package-archive";

type IntentLauncherModule = typeof import("expo-intent-launcher");

// The module is loaded on first use, not at import time. A native build that
// does not contain it (an older dev build) then runs without the update
// install step instead of crashing on the first screen.
const loadIntentLauncher = (): IntentLauncherModule | null => {
  try {
    return require("expo-intent-launcher") as IntentLauncherModule;
  } catch {
    return null;
  }
};

export const canInstallApk = (): boolean => loadIntentLauncher() !== null;

const startActivity = async (
  action: string,
  params?: { data?: string; type?: string; flags?: number },
): Promise<void> => {
  const launcher = loadIntentLauncher();
  if (!launcher)
    throw new Error("This build cannot open the Android installer.");
  await launcher.startActivityAsync(action, params);
};

/** Opens the Android installer on the downloaded file. */
export const runInstaller = async (path: string): Promise<void> => {
  const uri = await contentUriFor(path);
  await startActivity(INSTALL_ACTION, {
    data: uri,
    type: APK_MIME,
    // FLAG_GRANT_READ_URI_PERMISSION: the installer is a different process and
    // may not read the app cache without this.
    flags: 1,
  });
};

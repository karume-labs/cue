import { clearUpdateFiles } from "@/features/updates/downloader";
import { runInstaller } from "@/features/updates/installer";
import { formatSize } from "@/features/updates/manifest";
import { runUpdateCheck } from "@/features/updates/service-check";
import { cancelDownload } from "@/features/updates/service-download";

import { updateRuntime } from "@/features/updates/service-helpers";
import {
  setUpdatesState,
  skipVersion,
  useUpdatesStore,
} from "@/features/updates/store";

export { startDownload } from "@/features/updates/service-download";
export { takeInstallerOpened } from "@/features/updates/service-helpers";
export { cancelDownload };
/**
 * Reads the update file. At startup this is quiet: a failure leaves the app
 * alone. From Settings (`force`) the reason is shown.
 */
export const checkForUpdates = (
  force = false,
  allowPrompt = true,
): Promise<void> => {
  if (updateRuntime.activeCheck) return updateRuntime.activeCheck;
  const run = (async () => {
    try {
      await runUpdateCheck(force, allowPrompt);
    } finally {
      updateRuntime.activeCheck = null;
    }
  })();
  updateRuntime.activeCheck = run;
  return run;
};
/** Skips the update offered under the splash and continues into the app. */
export const skipLaunchUpdate = (): void => {
  const state = useUpdatesStore.getState();
  if (state.hardBlocked || state.required) return;
  if (state.manifest) skipVersion(state.manifest.versionCode);
  setUpdatesState({ launchPrompt: false, visible: false });
  if (state.phase === "downloading") {
    cancelDownload();
  } else if (state.phase === "ready") {
    void discardDownload();
  }
};
export const installUpdate = async (onPermissionNeeded: () => void) => {
  const { downloadedPath } = useUpdatesStore.getState();
  if (!downloadedPath) return;
  try {
    updateRuntime.installerOpened = true;
    await runInstaller(downloadedPath);
  } catch {
    updateRuntime.installerOpened = false;
    onPermissionNeeded();
  }
};
/** Removes the downloaded file once the dialog is closed for good. */
export const discardDownload = async (): Promise<void> => {
  setUpdatesState({
    downloadedPath: null,
    progress: 0,
    speed: 0,
    phase: "idle",
  });
  await clearUpdateFiles();
};
export const sizeLabel = (bytes: number): string => formatSize(bytes);

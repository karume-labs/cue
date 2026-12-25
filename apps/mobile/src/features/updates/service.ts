import {
  clearResumeRecord,
  clearUpdateFiles,
  downloadApk,
  updateFilePath,
} from "./downloader";
import { runInstaller } from "./installer";
import {
  apkForDevice,
  currentVersion,
  fetchUpdateManifest,
  formatSize,
  isNewer,
  isRequired,
  isTooFarBehind,
} from "./manifest";
import {
  clearUpdateDownloadNotice,
  updateDownloadNotice,
} from "./progressNotification";
import {
  forgetHardBlock,
  isSnoozed,
  markChecked,
  rememberHardBlock,
  setUpdatesState,
  shouldCheckNow,
  useUpdatesStore,
  wasSkipped,
} from "./store";

// One place for the whole update run: ask, offer, download, install. The dialog
// and the Settings row both call these, so the two paths cannot drift.

// A download in flight. Set false by Cancel; the file is removed.
let cancelToken: { cancelled: boolean } | null = null;
// The one running download promise, so leaving and opening the screen again
// joins it instead of starting a second download from zero.
let activeDownload: Promise<void> | null = null;

// True after the Android installer was opened. The sheet then knows that a
// return to the app means the install step is over.
let installerOpened = false;

/** Reads and clears the "installer was opened" mark. */
export const takeInstallerOpened = (): boolean => {
  if (!installerOpened) return false;
  installerOpened = false;
  return true;
};

const messageOf = (error: unknown): string =>
  error instanceof Error && error.message
    ? error.message
    : "The update could not be done. Try again later.";

/**
 * Reads the update file. At startup this is quiet: a failure leaves the app
 * alone. From Settings (`force`) the reason is shown.
 */
export const checkForUpdates = async (force = false): Promise<void> => {
  if (!force && !shouldCheckNow()) return;
  const { phase } = useUpdatesStore.getState();
  if (phase === "downloading" || phase === "ready") return;
  setUpdatesState({ phase: "checking", error: null });
  try {
    const manifest = await fetchUpdateManifest();
    markChecked();
    const current = currentVersion();
    if (!isNewer(manifest, current)) {
      // The running build is no longer behind (for example after installing
      // the update). Drop any saved hard block.
      forgetHardBlock();
      setUpdatesState({
        phase: "idle",
        manifest: null,
        apkKey: null,
        remoteSize: 0,
        error: null,
        required: false,
        hardBlocked: false,
        hardBlockManifest: null,
        visible: force,
      });
      return;
    }
    const pick = apkForDevice(manifest);
    if (!pick) throw new Error("The update file has no file for this phone.");
    const hardBlocked = isTooFarBehind(manifest, current);
    const required = isRequired(manifest, current) || hardBlocked;
    if (hardBlocked) {
      rememberHardBlock(manifest);
    } else {
      forgetHardBlock();
    }
    const quiet =
      !required && (isSnoozed() || wasSkipped(manifest.versionCode));
    setUpdatesState({
      phase: "available",
      manifest,
      apkKey: pick.key,
      remoteSize: pick.apk.size,
      progress: 0,
      error: null,
      required,
      hardBlocked,
      hardBlockManifest: hardBlocked ? manifest : null,
      downloadedPath: null,
      // A hard block is drawn by the full-screen gate, never by the sheet.
      visible: !hardBlocked && (!quiet || force),
    });
  } catch (error) {
    // Keep a saved hard block active: being offline must not unlock the app.
    const current = useUpdatesStore.getState();
    setUpdatesState({
      phase: "error",
      error: messageOf(error),
      visible: force && !current.hardBlocked,
    });
  }
};

export const startDownload = (): Promise<void> => {
  if (activeDownload) return activeDownload;
  const run = (async () => {
    const { manifest, apkKey } = useUpdatesStore.getState();
    if (!manifest || !apkKey) return;
    const apk = manifest.apks[apkKey];
    if (!apk) return;
    const path = updateFilePath(manifest.versionCode, apkKey);
    cancelToken = { cancelled: false };
    setUpdatesState({ phase: "downloading", error: null });
    let lastNotice = 0;
    try {
      const uri = await downloadApk(
        apk.url,
        path,
        (fraction, written, total) => {
          const clamped = Math.min(1, Math.max(0, fraction));
          setUpdatesState({ progress: clamped });
          // Status bar progress while Cue is in the background, at most four
          // updates a second.
          const now = Date.now();
          if (now - lastNotice > 250) {
            lastNotice = now;
            void updateDownloadNotice(
              clamped * 100,
              manifest.version,
              `${formatSize(written)} of ${formatSize(total || apk.size)}`,
            );
          }
        },
        cancelToken,
      );
      void clearUpdateDownloadNotice();
      // A download that ran while the sheet was closed brings the sheet back:
      // the update is ready, so the app says so. For a hard block the
      // full-screen gate shows the install step instead.
      setUpdatesState({
        phase: "ready",
        downloadedPath: uri,
        progress: 1,
        visible: true,
      });
    } catch (error) {
      void clearUpdateDownloadNotice();
      setUpdatesState({
        phase: "available",
        error: messageOf(error),
      });
    } finally {
      cancelToken = null;
      activeDownload = null;
    }
  })();
  activeDownload = run;
  return run;
};

export const cancelDownload = (): void => {
  if (cancelToken) cancelToken.cancelled = true;
  void clearUpdateDownloadNotice();
  void clearResumeRecord();
  setUpdatesState({ phase: "available", progress: 0 });
};

/** Opens the Android installer on the file. */
export const installUpdate = async (onPermissionNeeded: () => void) => {
  const { downloadedPath } = useUpdatesStore.getState();
  if (!downloadedPath) return;
  try {
    installerOpened = true;
    await runInstaller(downloadedPath);
  } catch {
    installerOpened = false;
    // The usual cause is the missing "install unknown apps" right: Android
    // refuses to open the installer for this app until the user allows it.
    onPermissionNeeded();
  }
};

/** Removes the downloaded file once the dialog is closed for good. */
export const discardDownload = async (): Promise<void> => {
  setUpdatesState({ downloadedPath: null, progress: 0, phase: "idle" });
  await clearUpdateFiles();
};

export const sizeLabel = (bytes: number): string => formatSize(bytes);

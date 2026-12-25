import { formatEta } from "@/lib/format";
import {
  clearResumeRecord,
  clearUpdateFiles,
  downloadApk,
  updateFilePath,
} from "./downloader";
import { runInstaller } from "./installer";
import { nextLaunchBlocked } from "./launchBlock";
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
  isLaunchGateOpen,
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
export const checkForUpdates = async (
  force = false,
  allowPrompt = true,
): Promise<void> => {
  // Releases the splash hold, whatever the result of the check.
  const finishStartupCheck = () => {
    if (!useUpdatesStore.getState().startupCheckDone) {
      setUpdatesState({ startupCheckDone: true });
    }
  };
  if (!force && !shouldCheckNow()) {
    finishStartupCheck();
    return;
  }
  const { phase } = useUpdatesStore.getState();
  if (phase === "downloading" || phase === "ready") {
    finishStartupCheck();
    return;
  }
  // Classify the check before it starts: the startup check is the one that runs
  // before `startupCheckDone`. A later check must never open the gate.
  const startupCheck = !useUpdatesStore.getState().startupCheckDone;
  setUpdatesState({ phase: "checking", error: null });
  let finished = false;
  const markDone = () => {
    if (finished) return;
    finished = true;
    finishStartupCheck();
  };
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
        launchBlocked: false,
        hardBlockManifest: null,
        visible: force,
      });
      markDone();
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
      speed: 0,
      error: null,
      required,
      hardBlocked,
      // A block found by the startup check opens the gate as soon as the
      // splash ends. A block found by a later check waits for the next start
      // (it is saved as hardBlockManifest).
      launchBlocked: nextLaunchBlocked({
        hardBlocked,
        wasLaunchBlocked: useUpdatesStore.getState().launchBlocked,
        startupCheck,
        gateOpen: isLaunchGateOpen(),
      }),
      hardBlockManifest: hardBlocked ? manifest : null,
      downloadedPath: null,
      // A hard block is drawn by the full-screen gate, never by the sheet. A
      // quiet foreground check never opens the sheet over the running app.
      visible: allowPrompt && !hardBlocked && (!quiet || force),
    });
    markDone();
  } catch (error) {
    // Keep a saved hard block active: being offline must not unlock the app.
    const current = useUpdatesStore.getState();
    setUpdatesState({
      phase: "error",
      error: messageOf(error),
      visible: allowPrompt && force && !current.hardBlocked,
    });
    markDone();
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
    setUpdatesState({
      phase: "downloading",
      error: null,
      progress: 0,
      speed: 0,
    });
    let lastNotice = 0;
    let lastWritten = 0;
    let lastSample = Date.now();
    let speed = 0;
    try {
      const uri = await downloadApk(
        apk.url,
        path,
        (fraction, written, total) => {
          const clamped = Math.min(1, Math.max(0, fraction));
          const now = Date.now();
          const dt = (now - lastSample) / 1000;
          // Speed is smoothed over the last samples so the ETA does not jump.
          if (dt >= 0.25) {
            const delta = written - lastWritten;
            if (delta > 0) {
              const instant = delta / dt;
              speed = speed > 0 ? speed * 0.6 + instant * 0.4 : instant;
            } else if (dt > 3) {
              speed = 0;
            }
            lastWritten = written;
            lastSample = now;
          }
          setUpdatesState({ progress: clamped, speed });
          // Status bar progress while Cue is in the background, at most four
          // updates a second.
          if (now - lastNotice > 250) {
            lastNotice = now;
            const totalBytes = total || apk.size;
            const eta = speed > 0 ? (totalBytes * (1 - clamped)) / speed : 0;
            const etaText = eta > 0 ? formatEta(eta) : "";
            void updateDownloadNotice(
              clamped * 100,
              manifest.version,
              `${formatSize(written)} of ${formatSize(totalBytes)}${etaText ? ` · ${etaText}` : ""}`,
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
        speed: 0,
        visible: true,
      });
    } catch (error) {
      void clearUpdateDownloadNotice();
      setUpdatesState({
        phase: "available",
        error: messageOf(error),
        speed: 0,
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
  setUpdatesState({ phase: "available", progress: 0, speed: 0 });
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
  setUpdatesState({
    downloadedPath: null,
    progress: 0,
    speed: 0,
    phase: "idle",
  });
  await clearUpdateFiles();
};

export const sizeLabel = (bytes: number): string => formatSize(bytes);

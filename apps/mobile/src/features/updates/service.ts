import { DownloadRate } from "@/lib/downloadRate";
import { etaSeconds, formatEta } from "@/lib/format";
import {
  clearResumeRecord,
  clearUpdateFiles,
  type DownloadCancelToken,
  downloadApk,
  updateFilePath,
} from "./downloader";
import { runInstaller } from "./installer";
import { nextLaunchBlocked, nextLaunchPrompt } from "./launchBlock";
import {
  apkForDevice,
  currentVersion,
  fetchUpdateManifest,
  formatSize,
  isNewer,
  isRequired,
  isTooFarBehind,
  STARTUP_FETCH_TIMEOUT_MS,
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
  skipVersion,
  useUpdatesStore,
  wasSkipped,
} from "./store";

// One place for the whole update run: ask, offer, download, install. The dialog
// and the Settings row both call these, so the two paths cannot drift.

// A download in flight. Set true by Cancel or Skip; the request stops and the
// partial file is removed.
let cancelToken: DownloadCancelToken | null = null;
// The one running download promise, so leaving and opening the screen again
// joins it instead of starting a second download from zero.
let activeDownload: Promise<void> | null = null;
// The one running check, so a resume event or a second tap cannot race a
// startup check with another request.
let activeCheck: Promise<void> | null = null;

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

const runUpdateCheck = async (
  force: boolean,
  allowPrompt: boolean,
): Promise<void> => {
  // Releases the splash hold, whatever the result of the check.
  const finishStartupCheck = () => {
    if (!useUpdatesStore.getState().startupCheckDone) {
      setUpdatesState({ startupCheckDone: true });
    }
  };
  const state = useUpdatesStore.getState();
  // Only the launch check (which may prompt the user under the splash) runs at
  // every start. Background and foreground checks keep the 6-hour interval.
  const startupCheck = !state.startupCheckDone && allowPrompt;
  if (!force && !startupCheck && !shouldCheckNow()) {
    finishStartupCheck();
    return;
  }
  if (state.phase === "downloading" || state.phase === "ready") {
    finishStartupCheck();
    return;
  }
  setUpdatesState({ phase: "checking", error: null });
  try {
    // The startup check holds the splash, so it gets a short timeout. A manual
    // or background check can wait longer for the file.
    const manifest = await fetchUpdateManifest(
      startupCheck ? STARTUP_FETCH_TIMEOUT_MS : undefined,
    );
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
        progress: 0,
        speed: 0,
        error: null,
        required: false,
        hardBlocked: false,
        launchBlocked: false,
        launchPrompt: false,
        downloadedPath: null,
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
    const previous = useUpdatesStore.getState();
    const launchPrompt = nextLaunchPrompt({
      promptable: !hardBlocked && !quiet,
      wasLaunchPrompt: previous.launchPrompt,
      startupCheck,
    });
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
      // (it is saved as the hard block manifest).
      launchBlocked: nextLaunchBlocked({
        hardBlocked,
        wasLaunchBlocked: previous.launchBlocked,
        startupCheck,
      }),
      launchPrompt,
      downloadedPath: null,
      // At launch the full-screen gate asks, so the sheet stays hidden. A hard
      // block also owns the whole screen. A quiet foreground check never opens
      // the sheet over the running app.
      visible:
        allowPrompt && !hardBlocked && !launchPrompt && (!quiet || force),
    });
  } catch (error) {
    // Keep a saved hard block active: being offline must not unlock the app.
    const current = useUpdatesStore.getState();
    setUpdatesState({
      phase: "error",
      error: messageOf(error),
      visible: allowPrompt && force && !current.hardBlocked,
    });
  } finally {
    finishStartupCheck();
  }
};

/**
 * Reads the update file. At startup this is quiet: a failure leaves the app
 * alone. From Settings (`force`) the reason is shown.
 */
export const checkForUpdates = (
  force = false,
  allowPrompt = true,
): Promise<void> => {
  if (activeCheck) return activeCheck;
  const run = (async () => {
    try {
      await runUpdateCheck(force, allowPrompt);
    } finally {
      activeCheck = null;
    }
  })();
  activeCheck = run;
  return run;
};

/** Skips the update offered under the splash and continues into the app. */
export const skipLaunchUpdate = (): void => {
  const state = useUpdatesStore.getState();
  if (state.hardBlocked || state.required) return;
  if (state.manifest) skipVersion(state.manifest.versionCode);
  setUpdatesState({ launchPrompt: false, visible: false });
  // Skipping ends the launch update for this session. Stop a running download
  // and drop any finished file, so no install sheet opens later.
  if (state.phase === "downloading") {
    cancelDownload();
  } else if (state.phase === "ready") {
    void discardDownload();
  }
};

export const startDownload = (): Promise<void> => {
  if (activeDownload) return activeDownload;
  const { manifest, apkKey } = useUpdatesStore.getState();
  const apk = manifest && apkKey ? manifest.apks[apkKey] : undefined;
  if (!manifest || !apkKey || !apk) return Promise.resolve();
  const path = updateFilePath(manifest.versionCode, apkKey);
  const token: DownloadCancelToken = { cancelled: false };
  cancelToken = token;
  setUpdatesState({
    phase: "downloading",
    error: null,
    progress: 0,
    speed: 0,
  });
  const run = (async () => {
    let lastNotice = 0;
    const rate = new DownloadRate();
    try {
      const uri = await downloadApk(
        apk.url,
        path,
        (fraction, written, total) => {
          const clamped = Math.min(1, Math.max(0, fraction));
          const now = Date.now();
          const speed = rate.observe(written, now);
          setUpdatesState({ progress: clamped, speed });
          // Status bar progress while Cue is in the background, at most one
          // update a second.
          if (now - lastNotice >= 1000) {
            lastNotice = now;
            const totalBytes = total || apk.size;
            const eta = etaSeconds(clamped, totalBytes, speed);
            const etaText = eta != null ? formatEta(eta) : "";
            void updateDownloadNotice(
              clamped * 100,
              manifest.version,
              `${formatSize(written)} of ${formatSize(totalBytes)}${etaText ? ` · ${etaText}` : ""}`,
            );
          }
        },
        token,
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
      if (token.cancelled) {
        // Cancel and Skip stop the request on purpose: no error is left over.
        setUpdatesState({
          phase: "available",
          error: null,
          progress: 0,
          speed: 0,
        });
      } else {
        setUpdatesState({
          phase: "available",
          error: messageOf(error),
          speed: 0,
        });
      }
    } finally {
      if (cancelToken === token) cancelToken = null;
      activeDownload = null;
    }
  })();
  activeDownload = run;
  return run;
};

export const cancelDownload = (): void => {
  if (cancelToken) {
    cancelToken.cancelled = true;
    cancelToken.stop?.();
  }
  void clearUpdateDownloadNotice();
  void clearResumeRecord();
  setUpdatesState({ phase: "available", progress: 0, speed: 0, error: null });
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

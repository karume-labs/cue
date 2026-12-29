import {
  nextLaunchBlocked,
  nextLaunchPrompt,
} from "@/features/updates/launch-block";
import {
  apkForDevice,
  currentVersion,
  fetchUpdateManifest,
  isNewer,
  isRequired,
  isTooFarBehind,
  STARTUP_FETCH_TIMEOUT_MS,
} from "@/features/updates/manifest";
import { messageOf } from "@/features/updates/service-helpers";
import {
  forgetHardBlock,
  isSnoozed,
  markChecked,
  rememberHardBlock,
  setUpdatesState,
  shouldCheckNow,
  useUpdatesStore,
  wasSkipped,
} from "@/features/updates/store";

export const runUpdateCheck = async (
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

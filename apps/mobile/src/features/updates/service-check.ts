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
  STARTUP_FETCH_TIMEOUT_MS,
} from "@/features/updates/manifest";
import {
  isTooFarBehind,
  manifestReleases,
} from "@/features/updates/release-history";
import { messageOf } from "@/features/updates/service-helpers";
import {
  forgetHardBlock,
  isSnoozed,
  markChecked,
  rememberHardBlock,
  rememberReleases,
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
    const releases = manifestReleases(manifest);
    const latest = releases[0];
    markChecked();
    rememberReleases(releases);
    const current = currentVersion();
    if (!isNewer(latest, current)) {
      // The running build is up to date. Drop any saved hard block, but keep
      // the release list so an earlier version can still be chosen.
      forgetHardBlock();
      setUpdatesState({
        phase: "idle",
        manifest: null,
        releases,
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
    const pick = apkForDevice(latest);
    if (!pick) throw new Error("The update file has no file for this phone.");
    const hardBlocked = isTooFarBehind(latest, current, releases);
    const required = isRequired(latest, current) || hardBlocked;
    if (hardBlocked) {
      rememberHardBlock(latest);
    } else {
      forgetHardBlock();
    }
    const quiet = !required && (isSnoozed() || wasSkipped(latest.versionCode));
    const previous = useUpdatesStore.getState();
    const launchPrompt = nextLaunchPrompt({
      promptable: !hardBlocked && !quiet,
      wasLaunchPrompt: previous.launchPrompt,
      startupCheck,
    });
    setUpdatesState({
      phase: "available",
      manifest: latest,
      releases,
      apkKey: pick.key,
      remoteSize: pick.apk.size,
      progress: 0,
      speed: 0,
      error: null,
      required,
      hardBlocked,
      // A block found by the startup check opens the gate as soon as the
      // splash ends. A block found later waits for the next start.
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

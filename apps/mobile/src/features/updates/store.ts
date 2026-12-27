import { create } from "zustand";
import { storage } from "@/features/shared/store/storage";
import { apkForDevice, currentVersion } from "./manifest";
import type { ApkKey, UpdateManifest } from "./types";

// Small, separate record for the updater: the last check, the version the user
// skipped, the day they tapped "Later", and a hard block that must survive a
// restart while the user is still on the old build.
const SAVED_KEY = "cue.updates";

interface Saved {
  lastCheckAt: number;
  snoozedUntil: number;
  skippedVersionCode: number;
  /** Latest update that forced a full-screen block, kept for offline starts. */
  hardBlockManifest?: UpdateManifest | null;
}

const DEFAULTS: Saved = {
  lastCheckAt: 0,
  snoozedUntil: 0,
  skippedVersionCode: 0,
  hardBlockManifest: null,
};

const readSaved = (): Saved => {
  const raw = storage.getString(SAVED_KEY);
  if (!raw) return { ...DEFAULTS };
  try {
    return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Saved>) };
  } catch {
    return { ...DEFAULTS };
  }
};

const writeSaved = (next: Saved): void => {
  storage.set(SAVED_KEY, JSON.stringify(next));
};

export type UpdatePhase =
  | "idle"
  | "checking"
  | "available"
  | "downloading"
  | "ready"
  | "error";

interface UpdatesState {
  phase: UpdatePhase;
  manifest: UpdateManifest | null;
  apkKey: ApkKey | null;
  remoteSize: number;
  progress: number;
  /** Measured download speed in bytes per second; 0 when unknown. */
  speed: number;
  error: string | null;
  /** The app must be updated before it is used again. */
  required: boolean;
  /** The installed build is more than 3 releases behind: block the whole UI. */
  hardBlocked: boolean;
  /**
   * The hard block was known before the app left the splash screen. Only then
   * does the full-screen gate open; a block found later is saved for the next
   * app start, so a running session is never interrupted.
   */
  launchBlocked: boolean;
  /**
   * A newer build within 3 releases was found at startup. The app stays behind
   * the splash until the user downloads, skips, or installs the update.
   */
  launchPrompt: boolean;
  /**
   * The startup update check finished (or was not needed). The splash screen
   * waits for this, so a hard block found on first launch is known before the
   * home screen shows.
   */
  startupCheckDone: boolean;
  /** The dialog is open. Set false by "Later" or "Skip this version". */
  visible: boolean;
  downloadedPath: string | null;
}

// Read a previous hard block at module load. The block stays active until the
// installed version reaches the blocked release, even when the first update
// check cannot reach the server.
const initialHardBlock = (): UpdateManifest | null => {
  const saved = readSaved();
  const blocked = saved.hardBlockManifest;
  if (!blocked) return null;
  if (blocked.versionCode > currentVersion().versionCode) return blocked;
  writeSaved({ ...saved, hardBlockManifest: null });
  return null;
};

const initialBlockManifest = initialHardBlock();
const initialPick = initialBlockManifest
  ? apkForDevice(initialBlockManifest)
  : null;

const INITIAL: UpdatesState = {
  phase: initialBlockManifest ? "available" : "idle",
  manifest: initialBlockManifest,
  apkKey: initialPick?.key ?? null,
  remoteSize: initialPick?.apk.size ?? 0,
  progress: 0,
  speed: 0,
  error: null,
  required: initialBlockManifest != null,
  hardBlocked: initialBlockManifest != null,
  launchBlocked: initialBlockManifest != null,
  launchPrompt: false,
  startupCheckDone: false,
  visible: false,
  downloadedPath: null,
};

export const useUpdatesStore = create<UpdatesState>(() => ({ ...INITIAL }));

export const setUpdatesState = (patch: Partial<UpdatesState>): void => {
  useUpdatesStore.setState(patch);
};

/** Save the hard block so a restart while still on the old build stays blocked. */
export const rememberHardBlock = (manifest: UpdateManifest): void => {
  writeSaved({ ...readSaved(), hardBlockManifest: manifest });
};

/** The block no longer applies (app updated, or server no longer requires it). */
export const forgetHardBlock = (): void => {
  const saved = readSaved();
  if (!saved.hardBlockManifest) return;
  writeSaved({ ...saved, hardBlockManifest: null });
};

/** Period for background checks. Every app start still checks for updates. */
export const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
export const SNOOZE_MS = 24 * 60 * 60 * 1000;

export const shouldCheckNow = (force = false): boolean => {
  if (force) return true;
  const saved = readSaved();
  return Date.now() - saved.lastCheckAt > CHECK_INTERVAL_MS;
};

export const markChecked = (): void => {
  writeSaved({ ...readSaved(), lastCheckAt: Date.now() });
};

export const wasSkipped = (versionCode: number): boolean =>
  readSaved().skippedVersionCode === versionCode;

export const skipVersion = (versionCode: number): void => {
  writeSaved({ ...readSaved(), skippedVersionCode: versionCode });
};

export const snooze = (): void => {
  writeSaved({ ...readSaved(), snoozedUntil: Date.now() + SNOOZE_MS });
};

export const isSnoozed = (): boolean => Date.now() < readSaved().snoozedUntil;

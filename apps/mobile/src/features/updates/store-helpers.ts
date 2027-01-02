import { create } from "zustand";
import { storage } from "@/features/shared/store/storage";
import { apkForDevice, currentVersion } from "@/features/updates/manifest";
import type {
  ApkKey,
  UpdateManifest,
  UpdateRelease,
} from "@/features/updates/types";

export const SAVED_KEY = "cue.updates";

export interface Saved {
  lastCheckAt: number;
  snoozedUntil: number;
  skippedVersionCode: number;
  /** Latest update that forced a full-screen block, kept for offline starts. */
  hardBlockManifest?: UpdateManifest | null;
  /** Last known release list, so the picker still opens when offline. */
  cachedReleases: UpdateRelease[];
}

export const DEFAULTS: Saved = {
  lastCheckAt: 0,
  snoozedUntil: 0,
  skippedVersionCode: 0,
  hardBlockManifest: null,
  cachedReleases: [],
};

export const readSaved = (): Saved => {
  const raw = storage.getString(SAVED_KEY);
  if (!raw) return { ...DEFAULTS };
  try {
    return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Saved>) };
  } catch {
    return { ...DEFAULTS };
  }
};

export const writeSaved = (next: Saved): void => {
  storage.set(SAVED_KEY, JSON.stringify(next));
};

export type UpdatePhase =
  "idle" | "checking" | "available" | "downloading" | "ready" | "error";

export interface UpdatesState {
  phase: UpdatePhase;
  /** Latest release on the server, before the user picks another one. */
  releases: UpdateRelease[];
  /** The selected release, or the latest release found by a check. */
  manifest: UpdateManifest | null;
  apkKey: ApkKey | null;
  remoteSize: number;
  progress: number;
  /** Measured download speed in bytes per second; 0 when unknown. */
  speed: number;
  error: string | null;
  /** The app must be updated before it is used again. */
  required: boolean;
  /** The installed build is more than 10 releases behind: block the whole UI. */
  hardBlocked: boolean;
  /**
   * The hard block was known before the app left the splash screen. Only then
   * does the full-screen gate open; a block found later is saved for the next
   * app start, so a running session is never interrupted.
   */
  launchBlocked: boolean;
  /**
   * A newer build within 10 releases was found at startup. The app stays
   * behind the splash until the user downloads, skips, or installs it.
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

export const initialHardBlock = (): UpdateManifest | null => {
  const saved = readSaved();
  const blocked = saved.hardBlockManifest;
  if (!blocked) return null;
  if (blocked.versionCode > currentVersion().versionCode) return blocked;
  writeSaved({ ...saved, hardBlockManifest: null });
  return null;
};

export const initialBlockManifest = initialHardBlock();
export const initialReleases = readSaved().cachedReleases;

export const initialPick = initialBlockManifest
  ? apkForDevice(initialBlockManifest)
  : null;

export const INITIAL: UpdatesState = {
  phase: initialBlockManifest ? "available" : "idle",
  releases: initialReleases,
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

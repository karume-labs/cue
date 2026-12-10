import { create } from "zustand";
import { storage } from "@/features/shared/store/storage";
import type { ApkKey, UpdateManifest } from "./types";

// Small, separate record for the updater: the last check, the version the user
// skipped, and the day they tapped "Later". Kept out of the main app store so a
// change here never touches user data.
const SAVED_KEY = "cue.updates";

interface Saved {
  lastCheckAt: number;
  snoozedUntil: number;
  skippedVersionCode: number;
}

const DEFAULTS: Saved = {
  lastCheckAt: 0,
  snoozedUntil: 0,
  skippedVersionCode: 0,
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
  error: string | null;
  /** The app must be updated before it is used again. */
  required: boolean;
  /** The dialog is open. Set false by "Later" or "Skip this version". */
  visible: boolean;
  downloadedPath: string | null;
}

const INITIAL: UpdatesState = {
  phase: "idle",
  manifest: null,
  apkKey: null,
  remoteSize: 0,
  progress: 0,
  error: null,
  required: false,
  visible: false,
  downloadedPath: null,
};

export const useUpdatesStore = create<UpdatesState>(() => ({ ...INITIAL }));

export const setUpdatesState = (patch: Partial<UpdatesState>): void => {
  useUpdatesStore.setState(patch);
};

/** A check no more often than this, unless the user asked from Settings. */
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

export const resetUpdates = (): void => {
  writeSaved({ ...DEFAULTS });
  useUpdatesStore.setState({ ...INITIAL });
};

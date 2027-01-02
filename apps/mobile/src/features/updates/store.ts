import { readSaved, writeSaved } from "@/features/updates/store-helpers";
import type { UpdateManifest, UpdateRelease } from "@/features/updates/types";

export {
  setUpdatesState,
  UpdatePhase,
  useUpdatesStore,
} from "@/features/updates/store-helpers";

/** Keep the last release list so the picker still has entries when offline. */
export const rememberReleases = (releases: UpdateRelease[]): void => {
  writeSaved({ ...readSaved(), cachedReleases: releases });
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

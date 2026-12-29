import { useAppStore } from "@/features/shared/store/use-app-store";

/** How long Cues keep a user's custom settings before resetting. */
export const MONTHLY_CUES_RESET_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Resets Cue preferences (level -> Heavy, nothing hidden) once a month.
 * Runs on app launch, on returning to the foreground, and from the background
 * task, so the reset still happens if the app is not opened for a while.
 */
export const runMonthlyCuesResetIfDue = (now = Date.now()): boolean => {
  const state = useAppStore.getState();
  const last = state.lastCuesResetAt ?? 0;
  if (last > 0 && now - last < MONTHLY_CUES_RESET_MS) return false;
  state.resetCuesPreferences(now);
  return true;
};

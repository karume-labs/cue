import { syncWidgets } from "@/services/widgets/widget-sync-helpers";

export { syncWidgets };

// Pushes a small snapshot of app state to the home screen widgets. The widgets
// read only this snapshot, so they still show the last state when the app is
// closed, and tapping a row opens the matching screen in Cue.

let pending: ReturnType<typeof setTimeout> | null = null;

/** Pushes the state now and after every store change, at most twice a second. */
export const scheduleWidgetSync = (): ReturnType<typeof setTimeout> => {
  if (pending) clearTimeout(pending);
  pending = setTimeout(() => {
    pending = null;
    void syncWidgets();
  }, 600);
  return pending;
};

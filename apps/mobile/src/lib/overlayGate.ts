import { useEffect, useId, useSyncExternalStore } from "react";

// One rule for every floating layer: one at a time. Dialogs report themselves
// here, and a tip waits while any dialog is open. Two layers on top of each
// other hide the thing behind them and make the user dismiss twice.
const openOverlays = new Set<string>();
const listeners = new Set<() => void>();
let snapshot = 0;

const emit = () => {
  snapshot = openOverlays.size;
  for (const listener of listeners) listener();
};

/** Marks a dialog as open or closed. Safe to call on every render. */
export const setOverlayOpen = (id: string, isOpen: boolean) => {
  if (isOpen === openOverlays.has(id)) return;
  if (isOpen) {
    openOverlays.add(id);
  } else {
    openOverlays.delete(id);
  }
  emit();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => snapshot > 0;

/** True while any registered dialog is open. */
export const useAnyOverlayOpen = () =>
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

/**
 * Registers one dialog instance while it is open. Each instance gets its own
 * id, so two dialogs never clear each other's mark.
 */
export const useOverlayRegistration = (open: boolean) => {
  const id = useId();
  useEffect(() => {
    setOverlayOpen(id, open);
    return () => setOverlayOpen(id, false);
  }, [id, open]);
};

import { create } from "zustand";

// One short message at a time, shown over the bottom of the app. Every action
// that changes something quietly (a bookmark, a download, a clip) says so here,
// so the user always knows what happened without a dialog.

export type ToastKind = "info" | "success" | "error";

export interface ToastAction {
  label: string;
  onPress: () => void;
}

interface ToastState {
  id: number;
  message: string | null;
  kind: ToastKind;
  durationMs: number;
  /** When set, the toast is clickable and shows this label as its action. */
  action: ToastAction | null;
  show: (
    message: string,
    kind?: ToastKind,
    durationMs?: number,
    action?: ToastAction | null,
  ) => void;
  hide: () => void;
}

let hideTimer: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastState>((set) => ({
  id: 0,
  message: null,
  kind: "info",
  durationMs: 2200,
  action: null,
  show: (message, kind = "info", durationMs = 2200, action = null) => {
    if (hideTimer) clearTimeout(hideTimer);
    const id = Date.now();
    set({ id, message, kind, durationMs, action });
    hideTimer = setTimeout(() => {
      hideTimer = null;
      set({ message: null, action: null });
    }, durationMs);
  },
  hide: () => {
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = null;
    set({ message: null, action: null });
  },
}));

/** Show a short toast from anywhere, including outside React. */
export const toast = (
  message: string,
  kind: ToastKind = "info",
  action?: ToastAction,
) => {
  // An action needs more time to read and tap than a plain status line.
  const durationMs = action ? 5000 : 2200;
  useToastStore.getState().show(message, kind, durationMs, action ?? null);
};

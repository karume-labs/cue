import { create } from "zustand";

// One short message at a time, shown over the bottom of the app. Every action
// that changes something quietly (a bookmark, a download, a clip) says so here,
// so the user always knows what happened without a dialog.

export type ToastKind = "info" | "success" | "error";

interface ToastState {
  id: number;
  message: string | null;
  kind: ToastKind;
  durationMs: number;
  show: (message: string, kind?: ToastKind, durationMs?: number) => void;
  hide: () => void;
}

let hideTimer: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastState>((set) => ({
  id: 0,
  message: null,
  kind: "info",
  durationMs: 2200,
  show: (message, kind = "info", durationMs = 2200) => {
    if (hideTimer) clearTimeout(hideTimer);
    const id = Date.now();
    set({ id, message, kind, durationMs });
    hideTimer = setTimeout(() => {
      hideTimer = null;
      set({ message: null });
    }, durationMs);
  },
  hide: () => {
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = null;
    set({ message: null });
  },
}));

/** Show a short toast from anywhere, including outside React. */
export const toast = (message: string, kind: ToastKind = "info") =>
  useToastStore.getState().show(message, kind);

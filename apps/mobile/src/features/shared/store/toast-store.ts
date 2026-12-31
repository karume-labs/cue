import { create } from "zustand";

// Short messages shown over the bottom of the app. Every action that changes
// something quietly (a bookmark, a download, a moment) says so here, so the user
// always knows what happened without a dialog. Up to three toasts stack at
// once; a new toast past that pops the oldest one to make room.

export type ToastKind = "info" | "success" | "error" | "warning";

export interface ToastAction {
  label: string;
  onPress: () => void;
}

export interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
  durationMs: number;
  /** When set, the toast is clickable and shows this label as its action. */
  action: ToastAction | null;
}

/** The most toasts on screen at once. */
export const MAX_TOASTS = 3;

interface ToastState {
  toasts: ToastItem[];
  show: (
    message: string,
    kind?: ToastKind,
    durationMs?: number,
    action?: ToastAction | null,
  ) => void;
  /** Removes one toast, for example after its action was pressed. */
  dismiss: (id: number) => void;
  /** Clears every toast at once. */
  hide: () => void;
}

const hideTimers = new Map<number, ReturnType<typeof setTimeout>>();
let nextId = 0;

const clearTimer = (id: number) => {
  const timer = hideTimers.get(id);
  if (timer) clearTimeout(timer);
  hideTimers.delete(id);
};

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  show: (message, kind = "info", durationMs = 4200, action = null) => {
    // A counter, not the clock: two toasts in the same millisecond must
    // still have different ids so the host animates each one.
    nextId += 1;
    const id = nextId;
    const item: ToastItem = { id, message, kind, durationMs, action };
    set((state) => {
      const next = [...state.toasts, item];
      // Keep the newest toasts and pop the oldest ones to make room.
      while (next.length > MAX_TOASTS) {
        const removed = next.shift();
        if (removed) clearTimer(removed.id);
      }
      return { toasts: next };
    });
    hideTimers.set(
      id,
      setTimeout(() => {
        hideTimers.delete(id);
        get().dismiss(id);
      }, durationMs),
    );
  },
  dismiss: (id) => {
    clearTimer(id);
    set((state) => ({
      toasts: state.toasts.filter((item) => item.id !== id),
    }));
  },
  hide: () => {
    for (const timer of hideTimers.values()) clearTimeout(timer);
    hideTimers.clear();
    set({ toasts: [] });
  },
}));

/** Show a short toast from anywhere, including outside React. */
export const toast = (
  message: string,
  kind: ToastKind = "info",
  action?: ToastAction,
) => {
  // An action needs more time to read and tap than a plain status line.
  const durationMs = action ? 6500 : 4200;
  const trimmed = message.trim();
  const text =
    trimmed.length > 0 && !/[.!?…]$/.test(trimmed) ? `${trimmed}.` : trimmed;
  useToastStore.getState().show(text, kind, durationMs, action ?? null);
};

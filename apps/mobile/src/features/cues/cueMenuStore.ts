import { create } from "zustand";

// The Cue long-press menu is one sheet for the whole app, so a list of cards
// does not mount one sheet per card. The store holds what the sheet shows:
// the Cue that was long-pressed, and whether it is already hidden.

export interface CueMenuTarget {
  /** The Cue id, e.g. "movie:123". */
  key: string;
  title: string;
  /** True after "Not interested", so the sheet offers Undo. */
  hidden: boolean;
}

interface CueMenuState {
  target: CueMenuTarget | null;
  open: (target: { key: string; title: string }) => void;
  markHidden: () => void;
  close: () => void;
}

export const useCueMenuStore = create<CueMenuState>()((set) => ({
  target: null,
  open: ({ key, title }) => set({ target: { key, title, hidden: false } }),
  markHidden: () =>
    set((state) =>
      state.target ? { target: { ...state.target, hidden: true } } : state,
    ),
  close: () => set({ target: null }),
}));

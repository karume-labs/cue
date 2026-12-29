import { create } from "zustand";
import { cueKey } from "@/features/cues/blend";
import type { Movie } from "@/types/movie";

// The card long-press menu is one sheet for the whole app, so a list of cards
// does not mount one sheet per card. The store holds what the sheet shows:
// the title that was long-pressed, whether it is a Cue, and whether that Cue
// is already hidden.

export interface CueMenuTarget {
  /** The Cue id, e.g. "movie:123". */
  key: string;
  title: string;
  /** The full title, so the sheet can like or unlike it. */
  movie: Movie;
  /** True only for a Cue card: the sheet then offers "Not interested". */
  isCue: boolean;
  /** True after "Not interested", so the sheet offers Undo. */
  hidden: boolean;
}

interface CueMenuState {
  target: CueMenuTarget | null;
  open: (target: { movie: Movie; isCue: boolean }) => void;
  markHidden: () => void;
  close: () => void;
}

export const useCueMenuStore = create<CueMenuState>()((set) => ({
  target: null,
  open: ({ movie, isCue }) =>
    set({
      target: {
        key: cueKey({ type: movie.mediaType, tmdbId: movie.tmdbId }),
        title: movie.title,
        movie,
        isCue,
        hidden: false,
      },
    }),
  markHidden: () =>
    set((state) =>
      state.target ? { target: { ...state.target, hidden: true } } : state,
    ),
  close: () => set({ target: null }),
}));

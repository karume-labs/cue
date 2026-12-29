import { useCallback } from "react";
import { useCueMenuStore } from "@/features/cues/cue-menu-store";
import type { Movie } from "@/types/movie";

// Long-press menu for a movie card. The menu is a bottom sheet (CueMenuSheet),
// not a system alert: any title can be liked from it, and for a Cue "Not
// interested" hides the Cue and the same sheet then offers an immediate Undo.
export const useCueMenu = () => {
  const openMenu = useCueMenuStore((state) => state.open);

  return useCallback(
    (movie: Movie, isCue = false) => {
      openMenu({ movie, isCue });
    },
    [openMenu],
  );
};

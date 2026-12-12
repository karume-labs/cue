import { useCallback } from "react";
import { cueKey } from "./blend";
import { useCueMenuStore } from "./cueMenuStore";

// Long-press menu for a Cue card. The menu is a bottom sheet (CueMenuSheet),
// not a system alert: "Not interested" hides the Cue and the same sheet then
// offers an immediate Undo.
export const useCueMenu = () => {
  const openMenu = useCueMenuStore((state) => state.open);

  return useCallback(
    (title: string, type: string, tmdbId: number) => {
      const key = cueKey({ type, tmdbId });
      console.info(`[cues] menu open ${key}`);
      openMenu({ key, title });
    },
    [openMenu],
  );
};

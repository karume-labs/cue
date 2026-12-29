import { useEffect, useMemo, useRef } from "react";
import { cueKey } from "@/features/cues/blend";
import { useCues, useTasteProfile } from "@/features/cues/use-cues-source";
import { useAppStore } from "@/features/shared/store/use-app-store";
import type { Movie } from "@/types/movie";

/**
 * The Cues as their own row, hidden and finished ones removed. Used for the
 * dedicated "Cues" row and the Cues screen.
 */
export const useCuesRow = (
  limit = 12,
): { movies: Movie[]; cues: Set<string>; isLoading: boolean } => {
  const _started = useRef(Date.now());
  const { candidates, isLoading } = useCues();
  const hiddenList = useAppStore((state) => state.hiddenCues);
  const taste = useTasteProfile();
  const hiddenKey = hiddenList.join(",");

  useEffect(() => {
    if (candidates.length === 0) return;
  }, [candidates.length]);

  return useMemo(() => {
    const hidden = new Set(hiddenKey ? hiddenKey.split(",") : []);
    const chosen = candidates
      .filter(({ cue, movie }) => {
        const key = cueKey(cue);
        if (hidden.has(key)) return false;
        if (taste.finished.has(movie.id)) return false;
        return true;
      })
      .slice(0, limit);
    return {
      movies: chosen.map(({ movie }) => movie),
      cues: new Set(chosen.map(({ cue }) => cueKey(cue))),
      // The shelf can draw a skeleton instead of leaving a gap that closes
      // when the Cue metadata arrives.
      isLoading,
    };
  }, [candidates, hiddenKey, taste, limit, isLoading]);
};

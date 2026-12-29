import { useMemo } from "react";
import { blendRow, cueKey } from "@/features/cues/blend";
import { useCues, useTasteProfile } from "@/features/cues/use-cues-source";
import { useAppStore } from "@/features/shared/store/use-app-store";
import type { Movie } from "@/types/movie";

export { primeCueMovie } from "@/features/cues/use-cues-data";
export { useCues, useTasteProfile };

interface UseCueRowOptions {
  contextGenres?: string[];
  contextFranchise?: string;
  allowFinished?: boolean;
  /** Cap on how many Cues a row takes, so a row with few real matches does not become mostly Cues. */
  maxCues?: number;
}

/**
 * Blends Cues into a row with the user's saved level and hidden list. Cheap:
 * the Cues come from the query cache, the taste from the store.
 */
export const useCueRow = (
  items: Movie[],
  options: UseCueRowOptions = {},
): { items: Movie[]; cues: Set<string> } => {
  const level = useAppStore((state) => state.settings.cuesLevel ?? "standard");
  const hiddenList = useAppStore((state) => state.hiddenCues);
  const taste = useTasteProfile();
  const { candidates } = useCues();
  const hiddenKey = hiddenList.join(",");
  const { contextGenres, contextFranchise, allowFinished, maxCues } = options;

  return useMemo(() => {
    const hidden = new Set(hiddenKey ? hiddenKey.split(",") : []);
    return blendRow(items, candidates, {
      level,
      hidden,
      taste,
      contextGenres,
      contextFranchise,
      allowFinished,
      maxCues,
    });
  }, [
    items,
    candidates,
    level,
    hiddenKey,
    taste,
    contextGenres,
    contextFranchise,
    allowFinished,
    maxCues,
  ]);
};

export { useCuesRow } from "@/features/cues/use-cues-row";
export { cueKey };

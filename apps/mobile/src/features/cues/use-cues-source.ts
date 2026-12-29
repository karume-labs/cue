import { useEffect, useMemo } from "react";
import {
  type CueCandidate,
  RECENT_WINDOW_MS,
  type TasteProfile,
  tasteFromHistory,
} from "@/features/cues/blend";
import { getCues } from "@/features/cues/cue-data";
import { newEpisodeIds } from "@/features/cues/new-episode";
import {
  ensureCueDetails,
  useCueDetailsStore,
} from "@/features/cues/use-cues-data";
import { useAppStore } from "@/features/shared/store/use-app-store";

/**
 * Metadata for every Cue, in the order of the list. The shared cache means a
 * screen switch reads memory instead of the disk and starts no new queries.
 */
export const useCues = (): {
  candidates: CueCandidate[];
  isLoading: boolean;
} => {
  // The list can change at startup, so it is read at render time.
  const cueList = getCues();
  const candidates = useCueDetailsStore((state) => state.candidates);
  const isLoading = useCueDetailsStore((state) => state.isLoading);
  useEffect(() => {
    ensureCueDetails(cueList);
  }, [cueList]);

  // J6: the Cues whose latest episode is under 24 h old right now. The key
  // keeps the log to one line per new set of Cues, not one per render.
  const newEpisodeKey = candidates
    .map(({ movie }) => movie.lastEpisodeAir ?? "")
    .join("|");
  const _newEpisodeCount = newEpisodeIds(
    candidates.map(({ movie }) => movie),
  ).length;
  useEffect(() => {
    if (!newEpisodeKey) return;
  }, [newEpisodeKey]);

  return { candidates, isLoading };
};

// Many Cue rows on one screen ask for the same taste profile from the same
// history object. Cache it per history snapshot so it is built once.
const tasteCache = new WeakMap<
  ReturnType<typeof useAppStore.getState>["watchHistory"],
  TasteProfile
>();

export const useTasteProfile = (): TasteProfile => {
  const history = useAppStore((state) => state.watchHistory);
  const taste = useMemo(() => {
    const cached = tasteCache.get(history);
    if (cached) return cached;
    const next = tasteFromHistory(Object.values(history));
    tasteCache.set(history, next);
    return next;
  }, [history]);

  // J3: proof for the 30-day recency term: franchises whose stored
  // last-watched time is inside the window.
  const cutoff = Date.now() - RECENT_WINDOW_MS;
  const _recent = [...taste.franchiseLastWatched.values()].filter(
    (at) => at > cutoff,
  ).length;
  const _genres = Object.keys(taste.genres).length;
  useEffect(() => {}, []);

  return taste;
};

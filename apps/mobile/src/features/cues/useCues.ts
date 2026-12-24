import { useEffect, useMemo, useRef } from "react";
import { create } from "zustand";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { cueCacheKey, readCue } from "@/services/tmdb/cueCache";
import { fetchMediaDetail } from "@/services/tmdb/endpoints";
import type { Movie } from "@/types/movie";
import {
  blendRow,
  type CueCandidate,
  cueKey,
  RECENT_WINDOW_MS,
  type TasteProfile,
  tasteFromHistory,
} from "./blend";
import { type Cue, getCues } from "./cueData";
import { newEpisodeIds } from "./newEpisode";

export const cueKeys = {
  all: ["cues"] as const,
  detail: (type: string, tmdbId: number) =>
    [...cueKeys.all, "detail", type, tmdbId] as const,
};

// One shared cache for every Cue. Before this, each hook on each screen read
// the 35 Cue files from disk again and started 35 queries again. A screen with
// three Cue rows did that 105 times, which held the JS thread during a screen
// switch. Now the work runs once per list and every screen reads the result.
const useCueDetailsStore = create<{
  candidates: CueCandidate[];
  isLoading: boolean;
}>(() => ({ candidates: [], isLoading: false }));

const detailCache = new Map<string, Movie>();
let activeList: Cue[] | null = null;
let scheduled = false;
let loadToken = 0;

const cueDetailKey = (cue: Cue) => `${cue.type}:${cue.tmdbId}`;

// The background preload calls this when it writes a Cue file, so a Cue that
// arrives later still shows up without waiting for the next app start.
export const primeCueMovie = (type: string, tmdbId: number, movie: Movie) => {
  detailCache.set(`${type}:${tmdbId}`, movie);
  if (activeList) publishCandidates(activeList);
};

const publishCandidates = (list: Cue[]) => {
  const candidates: CueCandidate[] = [];
  for (const cue of list) {
    const movie = detailCache.get(cueDetailKey(cue));
    if (movie) candidates.push({ cue, movie });
  }
  useCueDetailsStore.setState({ candidates });
};

const loadCueDetails = (list: Cue[]) => {
  const token = ++loadToken;
  for (const cue of list) {
    const key = cueDetailKey(cue);
    if (detailCache.has(key)) continue;
    const cached = readCue<Movie>(cueCacheKey(cue.type, cue.tmdbId));
    if (cached) detailCache.set(key, cached);
  }
  publishCandidates(list);
  const missing = list.filter((cue) => !detailCache.has(cueDetailKey(cue)));
  if (missing.length === 0) {
    useCueDetailsStore.setState({ isLoading: false });
    return;
  }
  useCueDetailsStore.setState({ isLoading: true });
  let remaining = missing.length;
  for (const cue of missing) {
    fetchMediaDetail(cue.type, cue.tmdbId)
      .then((movie) => {
        if (token !== loadToken) return;
        detailCache.set(cueDetailKey(cue), movie);
        publishCandidates(list);
      })
      .catch(() => {
        // Keep this Cue out of the rows. The background preload retries the
        // missing Cue file and the next app start reads it.
      })
      .finally(() => {
        if (token !== loadToken) return;
        remaining -= 1;
        if (remaining === 0) useCueDetailsStore.setState({ isLoading: false });
      });
  }
};

const ensureCueDetails = (list: Cue[]) => {
  if (activeList === list) return;
  activeList = list;
  // Let the first frame paint before the one-time disk read and requests.
  if (scheduled) return;
  scheduled = true;
  setTimeout(() => {
    scheduled = false;
    const current = activeList;
    if (!current) return;
    // Always publish the current list. A list that changed away and back to the
    // same value must still replace whatever the store holds now.
    loadCueDetails(current);
  }, 50);
};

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
  const newEpisodeCount = newEpisodeIds(
    candidates.map(({ movie }) => movie),
  ).length;
  useEffect(() => {
    if (!newEpisodeKey) return;
    console.info(`[cues] new episode cues=${newEpisodeCount}`);
  }, [newEpisodeKey, newEpisodeCount]);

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
  const recent = [...taste.franchiseLastWatched.values()].filter(
    (at) => at > cutoff,
  ).length;
  const genres = Object.keys(taste.genres).length;
  useEffect(() => {
    console.info(`[cues] taste recent=${recent} genres=${genres}`);
  }, [recent, genres]);

  return taste;
};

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

export { cueKey };

/**
 * The Cues as their own row, hidden and finished ones removed. Used for the
 * dedicated "Cues" row and the Cues screen.
 */
export const useCuesRow = (
  limit = 12,
): { movies: Movie[]; cues: Set<string>; isLoading: boolean } => {
  const started = useRef(Date.now());
  const { candidates, isLoading } = useCues();
  const hiddenList = useAppStore((state) => state.hiddenCues);
  const taste = useTasteProfile();
  const hiddenKey = hiddenList.join(",");

  useEffect(() => {
    if (candidates.length === 0) return;
    console.info(
      `[cues] row ready cues=${Math.min(candidates.length, limit)} ms=${Date.now() - started.current}`,
    );
  }, [candidates.length, limit]);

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

import { useQueries } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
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
import { getCues } from "./cueData";
import { newEpisodeIds } from "./newEpisode";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const cueKeys = {
  all: ["cues"] as const,
  detail: (type: string, tmdbId: number) =>
    [...cueKeys.all, "detail", type, tmdbId] as const,
};

/**
 * Metadata for every Cue, in the order of the list. Each entry is one cheap
 * TMDB detail call, cached for a week, so the Cues cost one request each.
 */
export const useCues = (): {
  candidates: CueCandidate[];
  isLoading: boolean;
} => {
  // The list can change at startup, so it is read at render time.
  const cueList = getCues();

  // Reading 35 Cue files and starting 35 queries on the first render held the
  // first Home frame for over a second, so the area under the chips was blank
  // before the skeletons could draw. The work starts after the first paint.
  const [active, setActive] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setActive(true), 50);
    return () => clearTimeout(timer);
  }, []);

  // Cache-first: the preload writes one file per Cue, so the rows paint from
  // disk before any request runs.
  const fromDisk = useMemo(
    () =>
      active
        ? cueList.map((cue) =>
            readCue<Movie>(cueCacheKey(cue.type, cue.tmdbId)),
          )
        : [],
    [cueList, active],
  );

  const results = useQueries({
    queries: cueList.map((cue, index) => ({
      queryKey: cueKeys.detail(cue.type, cue.tmdbId),
      queryFn: () => fetchMediaDetail(cue.type, cue.tmdbId),
      initialData: fromDisk[index] ?? undefined,
      initialDataUpdatedAt: fromDisk[index] ? Date.now() : undefined,
      staleTime: WEEK_MS,
      gcTime: Infinity,
      retry: 2,
      enabled: active,
    })),
  });

  const candidates = useMemo(() => {
    return cueList.flatMap((cue, index) => {
      const movie = results[index]?.data;
      return movie ? [{ cue, movie }] : [];
    });
  }, [cueList, results]);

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

  return {
    candidates,
    isLoading: results.some((result) => result.isLoading),
  };
};

export const useTasteProfile = (): TasteProfile => {
  const history = useAppStore((state) => state.watchHistory);
  const taste = useMemo(
    () => tasteFromHistory(Object.values(history)),
    [history],
  );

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
  const { contextGenres, contextFranchise, allowFinished } = options;

  return useMemo(() => {
    const hidden = new Set(hiddenKey ? hiddenKey.split(",") : []);
    return blendRow(items, candidates, {
      level,
      hidden,
      taste,
      contextGenres,
      contextFranchise,
      allowFinished,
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

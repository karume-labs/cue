import { useQueries } from "@tanstack/react-query";
import { useEffect, useMemo, useRef } from "react";
import { useAppStore } from "@/features/shared/store/useAppStore";
import {
  curatedKey as curatedFileKey,
  readCurated,
} from "@/services/tmdb/curatedCache";
import { fetchMediaDetail } from "@/services/tmdb/endpoints";
import type { Movie } from "@/types/movie";
import {
  blendRow,
  type CuratedCandidate,
  pickKey,
  type TasteProfile,
  tasteFromHistory,
} from "./blend";
import { CURATED_PICKS } from "./CuratedPicks";
import { newEpisodeIds } from "./newEpisode";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const curatedKeys = {
  all: ["curated"] as const,
  detail: (type: string, tmdbId: number) =>
    [...curatedKeys.all, "detail", type, tmdbId] as const,
};

/**
 * Metadata for every pick, in the order of the list. Each entry is one cheap
 * TMDB detail call, cached for a week, so the picks cost one request each.
 */
export const useCuratedCandidates = (): {
  candidates: CuratedCandidate[];
  isLoading: boolean;
} => {
  // Cache-first: the preload writes one file per pick, so the rows paint from
  // disk before any request runs.
  const fromDisk = useMemo(
    () =>
      CURATED_PICKS.map((pick) =>
        readCurated<Movie>(curatedFileKey(pick.type, pick.tmdbId)),
      ),
    [],
  );

  const results = useQueries({
    queries: CURATED_PICKS.map((pick, index) => ({
      queryKey: curatedKeys.detail(pick.type, pick.tmdbId),
      queryFn: () => fetchMediaDetail(pick.type, pick.tmdbId),
      initialData: fromDisk[index] ?? undefined,
      initialDataUpdatedAt: fromDisk[index] ? Date.now() : undefined,
      staleTime: WEEK_MS,
      gcTime: Infinity,
      retry: 2,
    })),
  });

  const candidates = useMemo(() => {
    return CURATED_PICKS.flatMap((pick, index) => {
      const movie = results[index]?.data;
      return movie ? [{ pick, movie }] : [];
    });
  }, [results]);

  // J6: the picks whose latest episode is under 24 h old right now. The key
  // keeps the log to one line per new set of picks, not one per render.
  const newEpisodeKey = candidates
    .map(({ movie }) => movie.lastEpisodeAir ?? "")
    .join("|");
  const newEpisodeCount = newEpisodeIds(
    candidates.map(({ movie }) => movie),
  ).length;
  useEffect(() => {
    if (!newEpisodeKey) return;
    console.info(`[curated] new episode picks=${newEpisodeCount}`);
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

  // J3: proof for the 30-day recency term.
  const recent = taste.recent.size;
  const genres = Object.keys(taste.genres).length;
  useEffect(() => {
    console.info(`[curated] taste recent=${recent} genres=${genres}`);
  }, [recent, genres]);

  return taste;
};

interface UseCuratedRowOptions {
  contextGenres?: string[];
  contextFranchise?: string;
  allowFinished?: boolean;
}

/**
 * Blends the picks into a row with the user's saved level and hidden list.
 * Cheap: the picks come from the query cache, the taste from the store.
 */
export const useCuratedRow = (
  items: Movie[],
  options: UseCuratedRowOptions = {},
): { items: Movie[]; picks: Set<string> } => {
  const level = useAppStore(
    (state) => state.settings.curatedLevel ?? "standard",
  );
  const hiddenList = useAppStore((state) => state.hiddenPicks);
  const taste = useTasteProfile();
  const { candidates } = useCuratedCandidates();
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

export { pickKey };

/**
 * The picks as their own row, hidden and finished ones removed. Used for the
 * dedicated "Cue picks" row and for empty states.
 */
export const useCuratedPicksRow = (
  limit = 12,
): { movies: Movie[]; picks: Set<string> } => {
  const started = useRef(Date.now());
  const { candidates } = useCuratedCandidates();
  const hiddenList = useAppStore((state) => state.hiddenPicks);
  const taste = useTasteProfile();
  const hiddenKey = hiddenList.join(",");

  useEffect(() => {
    if (candidates.length === 0) return;
    console.info(
      `[curated] row ready picks=${Math.min(candidates.length, limit)} ms=${Date.now() - started.current}`,
    );
  }, [candidates.length, limit]);

  return useMemo(() => {
    const hidden = new Set(hiddenKey ? hiddenKey.split(",") : []);
    const chosen = candidates
      .filter(({ pick, movie }) => {
        const key = pickKey(pick);
        if (hidden.has(key)) return false;
        if (taste.finished.has(movie.id)) return false;
        return true;
      })
      .slice(0, limit);
    return {
      movies: chosen.map(({ movie }) => movie),
      picks: new Set(chosen.map(({ pick }) => pickKey(pick))),
    };
  }, [candidates, hiddenKey, taste, limit]);
};

import type { CuratedLevel } from "@/features/shared/store/types";
import type { Movie } from "@/types/movie";
import type { CuratedPick } from "./CuratedPicks";

// Deterministic blend of the curated picks into any row of titles. No network:
// it only looks at the picks and the watch history passed in.

export const pickKey = (pick: { type: string; tmdbId: number }) =>
  `${pick.type}:${pick.tmdbId}`;

/** One pick every N slots for the level. */
const levelStep = (level: CuratedLevel) =>
  level === "light" ? 8 : level === "heavy" ? 2 : 4;

/**
 * Fixed slot indexes a pick may take inside a row of `n` items. Index 0 is
 * skipped so the picks are never always first, and never the whole row.
 */
export const pickSlots = (n: number, level: CuratedLevel): number[] => {
  const step = levelStep(level);
  if (n < step) return level === "light" ? [] : n >= 2 ? [1] : [];
  const slots: number[] = [];
  for (let i = 1; i < n; i += step) slots.push(i);
  return slots;
};

export interface TasteProfile {
  /** Genre name -> how often the user watched it. */
  genres: Record<string, number>;
  /** Franchises the user has watched at least one entry of. */
  franchises: Set<string>;
  /** Keys (`movie:123`) the user has finished. */
  finished: Set<string>;
  /** Movie ids (`movie:123`) watched in the last 30 days. */
  recent: Set<string>;
}

export const emptyTaste = (): TasteProfile => ({
  genres: {},
  franchises: new Set(),
  finished: new Set(),
  recent: new Set(),
});

/** The recency window for the watched-franchise term. */
export const RECENT_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

/** How many matching picks go first in search, for the level. */
export const searchPickLimit = (level: CuratedLevel): number =>
  level === "light" ? 1 : level === "standard" ? 2 : Number.POSITIVE_INFINITY;

export interface CuratedCandidate {
  pick: CuratedPick;
  movie: Movie;
}

export interface BlendOptions {
  level: CuratedLevel;
  hidden: Set<string>;
  taste: TasteProfile;
  /** Genres of the row's own titles, used to find picks that fit the row. */
  contextGenres?: string[];
  /** Franchise of the title the row belongs to ("More like this"). */
  contextFranchise?: string;
  /** Let finished picks show (only used by "More like this"). */
  allowFinished?: boolean;
}

const scoreCandidate = (
  candidate: CuratedCandidate,
  index: number,
  opts: BlendOptions,
  recentFranchises: Set<string>,
): number => {
  const genres = candidate.movie.genres ?? [];
  const watched = opts.taste.genres;
  const watchedGenreHits = genres.filter((g) => (watched[g] ?? 0) > 0).length;
  const genreScore = genres.length ? watchedGenreHits / genres.length : 0;

  const contextHits = (opts.contextGenres ?? []).filter((g) =>
    genres.includes(g),
  ).length;
  const contextScore = contextHits > 0 ? Math.min(contextHits, 2) / 2 : 0;

  const franchise =
    candidate.pick.franchise &&
    opts.taste.franchises.has(candidate.pick.franchise)
      ? 1
      : candidate.pick.franchise === opts.contextFranchise
        ? 1
        : 0;

  // Watched a title from this franchise in the last 30 days.
  const recent =
    recentFranchises.size > 0 &&
    candidate.pick.franchise !== undefined &&
    recentFranchises.has(candidate.pick.franchise)
      ? 1
      : 0;

  // Priority is a small, always-present term: it decides ties and puts the
  // list order first when the user has no history yet.
  const priority = 1 - index / 100;

  return (
    3 * genreScore + 2 * franchise + 2 * recent + 1 * contextScore + priority
  );
};

/**
 * Places picks into the fixed slots of a row. The other slots keep their
 * normal order. Returns the row and the keys of the picks inside it.
 */
export const blendRow = (
  items: Movie[],
  candidates: CuratedCandidate[],
  opts: BlendOptions,
): { items: Movie[]; picks: Set<string> } => {
  const picks = new Set<string>();
  const rowIds = new Set(items.map((item) => item.id));

  // Franchises the user watched in the last 30 days. A pick does not carry the
  // movie ids of its siblings, so the map is built from the whole candidate
  // list once.
  const recentFranchises = new Set<string>();
  for (const candidate of candidates) {
    if (!candidate.pick.franchise) continue;
    if (opts.taste.recent.has(candidate.movie.id))
      recentFranchises.add(candidate.pick.franchise);
  }

  const eligible = candidates
    .map((candidate, index) => ({ candidate, index }))
    .filter(({ candidate }) => {
      const key = pickKey(candidate.pick);
      if (opts.hidden.has(key)) return false;
      if (!opts.allowFinished && opts.taste.finished.has(key)) return false;
      return !rowIds.has(candidate.movie.id);
    })
    .sort((a, b) => {
      const diff =
        scoreCandidate(b.candidate, b.index, opts, recentFranchises) -
        scoreCandidate(a.candidate, a.index, opts, recentFranchises);
      if (diff !== 0) return diff;
      return a.index - b.index;
    });

  const chosen: CuratedCandidate[] = [];
  const perFranchise = new Map<string, number>();
  for (const { candidate } of eligible) {
    if (
      chosen.length >= pickSlots(Math.max(items.length, 8), opts.level).length
    )
      break;
    const franchise = candidate.pick.franchise;
    if (franchise) {
      const count = perFranchise.get(franchise) ?? 0;
      if (count >= 2) continue;
      perFranchise.set(franchise, count + 1);
    }
    chosen.push(candidate);
  }

  const slots = new Set(pickSlots(items.length, opts.level));
  const merged: Movie[] = [];
  let next = 0;
  let pickIndex = 0;
  for (let i = 0; i < items.length; i++) {
    if (slots.has(i) && pickIndex < chosen.length) {
      const candidate = chosen[pickIndex];
      pickIndex += 1;
      merged.push(candidate.movie);
      picks.add(pickKey(candidate.pick));
      continue;
    }
    merged.push(items[next]);
    next += 1;
  }
  // Any pick that found no fixed slot goes on the end, so a small row still
  // carries curation.
  for (; pickIndex < chosen.length; pickIndex++) {
    merged.push(chosen[pickIndex].movie);
    picks.add(pickKey(chosen[pickIndex].pick));
  }
  return { items: merged, picks };
};

/** Taste from the user's watch history. Cheap: no network. */
export const tasteFromHistory = (
  history: { currentTime: number; movie?: Movie; updatedAt?: number }[],
  now: number = Date.now(),
): TasteProfile => {
  const taste = emptyTaste();
  for (const entry of history) {
    const movie = entry.movie;
    if (!movie) continue;
    if (entry.updatedAt && now - entry.updatedAt < RECENT_WINDOW_MS) {
      taste.recent.add(movie.id);
    }
    const durationSeconds = (movie.runtime ?? 0) * 60;
    if (
      movie.mediaType === "movie" &&
      durationSeconds > 0 &&
      entry.currentTime >= durationSeconds * 0.95
    ) {
      taste.finished.add(movie.id);
    }
    for (const genre of movie.genres ?? []) {
      taste.genres[genre] = (taste.genres[genre] ?? 0) + 1;
    }
  }
  return taste;
};

import type { CueLevel } from "@/features/shared/store/types";
import type { Movie } from "@/types/movie";
import { type Cue, franchiseFor } from "./cueData";

// Deterministic blend of the curated picks into any row of titles. No network:
// it only looks at the picks and the watch history passed in.

export const cueKey = (pick: { type: string; tmdbId: number }) =>
  `${pick.type}:${pick.tmdbId}`;

/** One Cue every N slots for the level. */
const levelStep = (level: CueLevel) =>
  level === "light" ? 8 : level === "heavy" ? 2 : 4;

/**
 * Fixed slot indexes a pick may take inside a row of `n` items. Index 0 is
 * skipped so the picks are never always first, and never the whole row.
 */
export const cueSlots = (n: number, level: CueLevel): number[] => {
  // Cues are off: no slot in any row.
  if (level === "off") return [];
  const step = levelStep(level);
  if (n < step) return level === "light" ? [] : n >= 2 ? [1] : [];
  const slots: number[] = [];
  for (let i = 1; i < n; i += step) slots.push(i);
  return slots;
};

export interface TasteProfile {
  /** Genre name -> how often the user watched it. */
  genres: Record<string, number>;
  /** Franchise -> the stored last-watched time (ms) of any of its titles. */
  franchiseLastWatched: Map<string, number>;
  /** Keys (`movie:123`) the user has finished. */
  finished: Set<string>;
}

export const emptyTaste = (): TasteProfile => ({
  genres: {},
  franchiseLastWatched: new Map(),
  finished: new Set(),
});

/** The recency window for the watched-franchise term. */
export const RECENT_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

/** How many matching picks go first in search, for the level. */
export const searchCueLimit = (level: CueLevel): number =>
  level === "off"
    ? 0
    : level === "light"
      ? 1
      : level === "standard"
        ? 2
        : Number.POSITIVE_INFINITY;

/**
 * Places matching picks into a search list. The level sets the share, the same
 * way it does for a row: the first pick takes slot 1, then the next every 8
 * (Light), 4 (Standard) or 2 (Heavy) slots. A pick that does not lead keeps its
 * normal TMDB place; one the list does not hold goes on the end, so no match is
 * lost.
 */
export const placeSearchCues = (
  results: Movie[],
  picks: CueCandidate[],
  level: CueLevel,
): { items: Movie[]; cueIds: Set<string> } => {
  const step = levelStep(level);
  const leading = Math.min(picks.length, searchCueLimit(level));
  const target = results.length + leading;

  // Output positions a leading pick may take: 1, 1 + step, ...
  const slots = new Set<number>();
  for (let i = 1; i < target && slots.size < leading; i += step) slots.add(i);

  const items: Movie[] = [];
  const cueIds = new Set<string>();
  let resultIndex = 0;
  while (items.length < target) {
    if (slots.has(items.length) && cueIds.size < leading) {
      const candidate = picks[cueIds.size];
      items.push(candidate.movie);
      cueIds.add(candidate.movie.id);
      continue;
    }
    if (resultIndex < results.length) {
      const movie = results[resultIndex];
      resultIndex += 1;
      // A pick that already leads is not shown a second time.
      if (cueIds.has(movie.id)) continue;
      items.push(movie);
      continue;
    }
    if (cueIds.size >= leading) break;
    const candidate = picks[cueIds.size];
    items.push(candidate.movie);
    cueIds.add(candidate.movie.id);
  }
  // A match the list does not hold still shows, at the end.
  for (const candidate of picks) {
    if (cueIds.has(candidate.movie.id)) continue;
    if (items.some((movie) => movie.id === candidate.movie.id)) continue;
    items.push(candidate.movie);
  }
  return { items, cueIds };
};

export interface CueCandidate {
  cue: Cue;
  movie: Movie;
}

export interface BlendOptions {
  level: CueLevel;
  hidden: Set<string>;
  taste: TasteProfile;
  /** Genres of the row's own titles, used to find picks that fit the row. */
  contextGenres?: string[];
  /** Franchise of the title the row belongs to ("More like this"). */
  contextFranchise?: string;
  /** Let finished picks show (only used by "More like this"). */
  allowFinished?: boolean;
  /** Cap on how many Cues a row takes, so a row with few real matches does not become mostly Cues. */
  maxCues?: number;
  /** Current time in ms. A test passes a fixed value. */
  now?: number;
}

const scoreCandidate = (
  candidate: CueCandidate,
  index: number,
  opts: BlendOptions,
  now: number,
): number => {
  const genres = candidate.movie.genres ?? [];
  const watched = opts.taste.genres;
  const watchedGenreHits = genres.filter((g) => (watched[g] ?? 0) > 0).length;
  const genreScore = genres.length ? watchedGenreHits / genres.length : 0;

  const contextHits = (opts.contextGenres ?? []).filter((g) =>
    genres.includes(g),
  ).length;
  const contextScore = contextHits > 0 ? Math.min(contextHits, 2) / 2 : 0;

  // Row context: the pick belongs to the franchise of the title the row is
  // about ("More like this").
  const context =
    candidate.cue.franchise !== undefined &&
    candidate.cue.franchise === opts.contextFranchise
      ? 1
      : 0;

  // 30-day recency: the stored last-watched time of this franchise. A
  // franchise the user watched longer ago adds nothing.
  const lastWatched = candidate.cue.franchise
    ? opts.taste.franchiseLastWatched.get(candidate.cue.franchise)
    : undefined;
  const recent =
    lastWatched !== undefined && now - lastWatched < RECENT_WINDOW_MS ? 1 : 0;

  // Priority is a small, always-present term: it decides ties and puts the
  // list order first when the user has no history yet.
  const priority = 1 - index / 100;

  return 3 * genreScore + 2 * recent + 1 * contextScore + context + priority;
};

/**
 * Places picks into the fixed slots of a row. The other slots keep their
 * normal order. Returns the row and the keys of the picks inside it.
 */
export const blendRow = (
  items: Movie[],
  candidates: CueCandidate[],
  opts: BlendOptions,
): { items: Movie[]; cues: Set<string> } => {
  const cues = new Set<string>();
  const rowIds = new Set(items.map((item) => item.id));
  const now = opts.now ?? Date.now();

  const eligible = candidates
    .map((candidate, index) => ({ candidate, index }))
    .filter(({ candidate }) => {
      const key = cueKey(candidate.cue);
      if (opts.hidden.has(key)) return false;
      if (!opts.allowFinished && opts.taste.finished.has(key)) return false;
      return !rowIds.has(candidate.movie.id);
    })
    .sort((a, b) => {
      const diff =
        scoreCandidate(b.candidate, b.index, opts, now) -
        scoreCandidate(a.candidate, a.index, opts, now);
      if (diff !== 0) return diff;
      return a.index - b.index;
    });

  const chosen: CueCandidate[] = [];
  const perFranchise = new Map<string, number>();
  const maxCues = opts.maxCues ?? Number.POSITIVE_INFINITY;
  for (const { candidate } of eligible) {
    if (chosen.length >= maxCues) break;
    if (chosen.length >= cueSlots(Math.max(items.length, 8), opts.level).length)
      break;
    const franchise = candidate.cue.franchise;
    if (franchise) {
      const count = perFranchise.get(franchise) ?? 0;
      if (count >= 2) continue;
      perFranchise.set(franchise, count + 1);
    }
    chosen.push(candidate);
  }

  const slots = new Set(cueSlots(items.length, opts.level));
  const merged: Movie[] = [];
  let next = 0;
  let cueIndex = 0;
  for (let i = 0; i < items.length; i++) {
    if (slots.has(i) && cueIndex < chosen.length) {
      const candidate = chosen[cueIndex];
      cueIndex += 1;
      merged.push(candidate.movie);
      cues.add(cueKey(candidate.cue));
      continue;
    }
    merged.push(items[next]);
    next += 1;
  }
  // Any Cue that found no fixed slot goes on the end, so a small row still
  // carries curation.
  for (; cueIndex < chosen.length; cueIndex++) {
    merged.push(chosen[cueIndex].movie);
    cues.add(cueKey(chosen[cueIndex].cue));
  }
  return { items: merged, cues };
};

/** Taste from the user's watch history. Cheap: no network. */
export const tasteFromHistory = (
  history: { currentTime: number; movie?: Movie; updatedAt?: number }[],
): TasteProfile => {
  const taste = emptyTaste();
  for (const entry of history) {
    const movie = entry.movie;
    if (!movie) continue;
    // The recency term reads the stored last-watched time of the franchise,
    // not "this franchise is somewhere in the history".
    const franchise = franchiseFor(movie);
    const at = entry.updatedAt ?? 0;
    if (franchise && at > (taste.franchiseLastWatched.get(franchise) ?? 0)) {
      taste.franchiseLastWatched.set(franchise, at);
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

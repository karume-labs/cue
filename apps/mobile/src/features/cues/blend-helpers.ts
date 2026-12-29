import type { Cue } from "@/features/cues/cue-data";
import type { CueLevel } from "@/features/shared/store/types";
import type { Movie } from "@/types/movie";

export interface TasteProfile {
  /** Genre name -> how often the user watched it. */
  genres: Record<string, number>;
  /** Franchise -> the stored last-watched time (ms) of any of its titles. */
  franchiseLastWatched: Map<string, number>;
  /** Keys (`movie:123`) the user has finished. */
  finished: Set<string>;
}

export const RECENT_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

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

export const scoreCandidate = (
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

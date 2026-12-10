import type { Movie } from "@/types/movie";
import type { CueCandidate } from "./blend";

// Matches a typed query against the Cues: title, short name and alias.
// Higher score wins; 0 means no match.

/**
 * Lower case, accent-free text for matching. A Cue from an older cache can
 * arrive with no title, or with something that is not a string, so anything
 * that is not text becomes an empty string instead of a crash.
 */
export const normalizeText = (value: unknown): string => {
  const text =
    typeof value === "string"
      ? value
      : typeof value === "number" && Number.isFinite(value)
        ? String(value)
        : "";
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const scoreOne = (haystack: string, query: string): number => {
  if (!haystack || !query) return 0;
  if (haystack === query) return 100;
  if (haystack.startsWith(query)) return 80;
  if (haystack.split(" ").some((word) => word.startsWith(query))) return 60;
  if (haystack.includes(query)) return 40;
  return 0;
};

export const cueScore = (candidate: CueCandidate, rawQuery: string): number => {
  const query = normalizeText(rawQuery);
  if (query.length < 2) return 0;
  // A Cue from an older cache file can arrive without a title.
  const title = normalizeText(candidate.movie?.title);
  const original = normalizeText(
    candidate.movie?.title_english || candidate.movie?.title,
  );
  const aliasList = Array.isArray(candidate.cue.aliases)
    ? candidate.cue.aliases
    : [];
  const aliases = aliasList.map((alias) => normalizeText(alias));

  let best = Math.max(scoreOne(title, query), scoreOne(original, query));
  for (const alias of aliases) {
    best = Math.max(best, scoreOne(alias, query) - 5);
  }
  if (candidate.cue.franchise) {
    best = Math.max(
      best,
      scoreOne(normalizeText(candidate.cue.franchise), query) - 10,
    );
  }
  return Math.max(best, 0);
};

export const matchCues = (
  candidates: CueCandidate[],
  query: string,
): CueCandidate[] =>
  candidates
    .map((candidate) => ({ candidate, score: cueScore(candidate, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.candidate);

/** Cues that share a genre with the query's closest TMDB result. */
export const relatedCues = (
  candidates: CueCandidate[],
  genres: string[],
): CueCandidate[] => {
  if (genres.length === 0) return candidates.slice(0, 6);
  return candidates
    .filter((candidate) =>
      (candidate.movie.genres ?? []).some((genre) => genres.includes(genre)),
    )
    .slice(0, 6);
};

export type { Movie };

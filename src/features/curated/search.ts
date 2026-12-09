import type { Movie } from "@/types/movie";
import type { CuratedCandidate } from "./blend";

// Matches a typed query against the picks: title, short name and alias.
// Higher score wins; 0 means no match.

export const normalizeText = (value: string | undefined | null): string =>
  (value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const scoreOne = (haystack: string, query: string): number => {
  if (!haystack || !query) return 0;
  if (haystack === query) return 100;
  if (haystack.startsWith(query)) return 80;
  if (haystack.split(" ").some((word) => word.startsWith(query))) return 60;
  if (haystack.includes(query)) return 40;
  return 0;
};

export const pickScore = (
  candidate: CuratedCandidate,
  rawQuery: string,
): number => {
  const query = normalizeText(rawQuery);
  if (query.length < 2) return 0;
  // A pick from an older cache file can arrive without a title.
  const title = normalizeText(candidate.movie.title);
  const original = normalizeText(
    candidate.movie.title_english || candidate.movie.title,
  );
  const aliases = (candidate.pick.aliases ?? []).map((alias) =>
    normalizeText(alias),
  );

  let best = Math.max(scoreOne(title, query), scoreOne(original, query));
  for (const alias of aliases) {
    best = Math.max(best, scoreOne(alias, query) - 5);
  }
  if (candidate.pick.franchise) {
    best = Math.max(
      best,
      scoreOne(normalizeText(candidate.pick.franchise), query) - 10,
    );
  }
  return Math.max(best, 0);
};

export const matchPicks = (
  candidates: CuratedCandidate[],
  query: string,
): CuratedCandidate[] =>
  candidates
    .map((candidate) => ({ candidate, score: pickScore(candidate, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.candidate);

/** Picks that share a genre with the query's closest TMDB result. */
export const relatedPicks = (
  candidates: CuratedCandidate[],
  genres: string[],
): CuratedCandidate[] => {
  if (genres.length === 0) return candidates.slice(0, 6);
  return candidates
    .filter((candidate) =>
      (candidate.movie.genres ?? []).some((genre) => genres.includes(genre)),
    )
    .slice(0, 6);
};

export type { Movie };

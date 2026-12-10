import type { Movie } from "@/types/movie";

// A local search index over the titles the app already holds (Cues, library,
// watch history, downloads). It runs in JS with no download and no native
// module, so it works on every build. It makes search useful when the network
// answer is poor: a typo, a short name, a title the user already keeps.

export interface SearchDoc {
  id: string;
  movie: Movie;
  /** Every name the title answers to: title, short name, aliases. */
  names: string[];
  /** Extra words: year, genres, season or episode labels. */
  extra: string;
  /** Higher wins a tie: library 3, history 2, download 1, Cue 0. */
  boost: number;
}

const stopWords = new Set(["the", "a", "an", "of", "and", "in", "on", "to"]);

export const tokenize = (text: string): string[] =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((token) => token.length > 0 && !stopWords.has(token));

/** True when b is one edit away from a (a letter added, dropped or changed). */
const oneEditApart = (a: string, b: string): boolean => {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a === b) return true;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    edits++;
    if (edits > 1) return false;
    if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else {
      i++;
      j++;
    }
  }
  return true;
};

const compile = (doc: SearchDoc) => ({
  doc,
  names: doc.names.map((name) => tokenize(name)).filter((w) => w.length > 0),
  extra: tokenize(doc.extra),
  length: Math.max(1, tokenize(doc.names.join(" ")).length),
});

type Compiled = ReturnType<typeof compile>;

export const buildIndex = (docs: SearchDoc[]): Compiled[] =>
  docs.map((doc) => compile(doc));

/** Score one document for the query tokens. 0 means no match. */
export const scoreDoc = (entry: Compiled, queryTokens: string[]): number => {
  if (queryTokens.length === 0) return 0;
  let score = 0;
  for (const query of queryTokens) {
    let best = 0;
    for (const name of entry.names) {
      if (name.some((word) => word === query)) best = Math.max(best, 12);
      else if (name.some((word) => word.startsWith(query))) {
        best = Math.max(best, 9);
      } else if (query.length >= 4) {
        // Typo tolerance: only for words long enough that a slip is likely.
        if (name.some((word) => oneEditApart(word, query))) {
          best = Math.max(best, 5);
        }
      }
    }
    if (best === 0 && entry.extra.some((word) => word.startsWith(query))) {
      best = 3;
    }
    // A document must match the first token; other tokens add to the score.
    if (best === 0) return 0;
    score += best;
  }
  // Shorter titles are more likely to be what the user meant.
  return score + entry.doc.boost - entry.length * 0.1;
};

export interface AdvancedHit {
  movie: Movie;
  /** Document id, so a caller can tell a library item from a remote one. */
  id: string;
  score: number;
}

/** Ranked local hits. Empty when nothing passes. No filler titles. */
export const searchLocal = (
  index: Compiled[],
  query: string,
  limit = 12,
): AdvancedHit[] => {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];
  const hits: AdvancedHit[] = [];
  for (const entry of index) {
    const score = scoreDoc(entry, tokens);
    if (score > 0)
      hits.push({ movie: entry.doc.movie, id: entry.doc.id, score });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
};

/** Removes hits that a remote answer already shows. */
export const withoutKnown = (
  hits: AdvancedHit[],
  known: Movie[],
): AdvancedHit[] => {
  const ids = new Set(known.map((movie) => movie.id));
  return hits.filter((hit) => !ids.has(hit.movie.id));
};

import {
  isYearWord,
  matchTitle,
  normalizeQuery,
  requiredWordHits,
} from "@/features/search/engine-helpers";
import type { Movie } from "@/types/movie";

export type SearchScope =
  | "all"
  | "title"
  | "keywords"
  | "episodes"
  | "description";

export interface SearchDocument {
  movie: Movie;
  names: string[];
  keywords: string[];
  episodeTitles: string[];
  episodeDescriptions: string[];
  descriptions: string[];
}

/** Semantic-only results stay behind every direct word match. */
export const SEMANTIC_FALLBACK_SCORE = 1000;
const textMatch = (
  text: string,
  q: string,
  words: string[],
): { phrase: number; exact: number; prefix: number } | null => {
  const t = normalizeQuery(text);
  if (!t) return null;
  const padded = ` ${t} `;
  const phrase =
    t === q ? 3 : t.startsWith(`${q} `) ? 2 : padded.includes(` ${q} `) ? 1 : 0;
  const textWords = t.split(" ");
  let exact = 0;
  let prefix = 0;
  for (const word of words) {
    if (textWords.includes(word)) {
      exact += 1;
      continue;
    }
    if (
      word.length >= 3 &&
      textWords.some((candidate) => candidate.startsWith(word))
    ) {
      prefix += 1;
    }
  }
  if (phrase === 0 && exact + prefix < requiredWordHits(words.length)) {
    return null;
  }
  return { phrase, exact, prefix };
};

const bestTextScore = (
  texts: string[],
  q: string,
  words: string[],
  base: number,
): number => {
  let best = 0;
  for (const text of texts) {
    const match = textMatch(text, q, words);
    if (!match) continue;
    const { exact, prefix, phrase } = match;
    const score =
      phrase === 3
        ? base + 3000
        : phrase === 2
          ? base + 2500
          : phrase === 1
            ? base + 2200
            : exact === words.length
              ? base + 1800 + exact * 20
              : exact > 0
                ? base + 800 + exact * 30 + prefix * 10
                : Math.round(base * 0.55) + prefix * 20;
    best = Math.max(best, score);
  }
  return best;
};
const phraseLevel = (name: string, q: string): number => {
  const t = normalizeQuery(name);
  if (t === q) return 3;
  if (t.startsWith(`${q} `)) return 2;
  return ` ${t} `.includes(` ${q} `) ? 1 : 0;
};

const titleScoreFor = (doc: SearchDocument, q: string): number => {
  let best = matchTitle(doc.names[0] ?? "", q);
  let level = phraseLevel(doc.names[0] ?? "", q);
  for (const name of doc.names.slice(1)) {
    const match = matchTitle(name, q);
    if (match.score > best.score) best = match;
    level = Math.max(level, phraseLevel(name, q));
  }
  if (level > 0) return level === 3 ? 100000 : level === 2 ? 90000 : 85000;
  if (best.score <= 0) return 0;
  if (best.exactWords === best.queryWords && best.exactWords > 0) {
    return 72000 + Math.min(best.exactWords, 5) * 200;
  }
  if (best.exactWords > 0) {
    const extra = Math.min(best.prefixWords, 3) * 20;
    return 68000 + Math.min(best.exactWords, 5) * 150 + extra;
  }
  return 36000 + Math.min(best.prefixWords, 3) * 40;
};

export const scoreSearchDocument = (
  doc: SearchDocument,
  query: string,
  scope: SearchScope = "all",
): number => {
  const q = normalizeQuery(query);
  if (!q) return 0;
  const queryWords = q.split(" ").filter(Boolean);
  // A year narrows a title; it is not a word match on its own.
  const words = queryWords.filter((word) => !isYearWord(word));
  if (words.length === 0) return 0;

  let best = 0;
  if (scope === "all" || scope === "title") {
    best = Math.max(best, titleScoreFor(doc, q));
  }
  if (scope === "all" || scope === "keywords") {
    best = Math.max(best, bestTextScore(doc.keywords, q, words, 58000));
  }
  if (scope === "all" || scope === "episodes") {
    best = Math.max(
      best,
      bestTextScore(doc.episodeTitles, q, words, 56000),
      bestTextScore(doc.episodeDescriptions, q, words, 50000),
    );
  }
  if (scope === "all" || scope === "description") {
    best = Math.max(best, bestTextScore(doc.descriptions, q, words, 48000));
  }
  if (best <= 0) return 0;

  const yearWord = queryWords.find((word) => isYearWord(word));
  if (yearWord) {
    best += String(doc.movie.year ?? "").startsWith(yearWord) ? 300 : -30;
  }
  return Math.max(1, best);
};

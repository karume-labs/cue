import type { Movie } from "@/types/movie";

// One keyword engine for every search bar in the app. It is pure: the screens
// give it items and a query, and it gives back the same items in a useful
// order.
//
// The order has three steps, and the third one is a gate:
//   1. a title that carries the whole query, as typed;
//   2. a title that carries the typed words as whole words, then as word
//      starts;
//   3. anything else is dropped.
// Step 3 stops a long query from answering with a title that shares one small
// word with it ("home animation for the booves and planets" must not answer
// with "Home").

/** Lower case, no accents, one space between words. */
export const normalizeQuery = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** True for a four-digit year, which narrows a title instead of naming one. */
const isYearWord = (word: string): boolean => /^(19|20)\d{2}$/.test(word);

/** What one title has in common with one query. */
export interface TitleMatch {
  /** Higher is better. 0 means the title does not answer the query. */
  score: number;
  /** The whole query sits in the title, as typed. */
  phrase: boolean;
  /** Query words that are a whole word of the title. */
  exactWords: number;
  /** Query words that are the start of a title word. */
  prefixWords: number;
  /** Query words that matched, as a whole word or as a word start. */
  matchedWords: number;
  /** Words in the query. */
  queryWords: number;
}

const NO_MATCH: TitleMatch = {
  score: 0,
  phrase: false,
  exactWords: 0,
  prefixWords: 0,
  matchedWords: 0,
  queryWords: 0,
};

/**
 * The words of a query that must land in a title before it may be shown. One
 * word must land. Two or three words need two. A longer query needs half of its
 * words, so one shared small word is not enough.
 */
export const requiredWordHits = (queryWords: number): number => {
  if (queryWords <= 1) return 1;
  return Math.max(2, Math.ceil(queryWords / 2));
};

/**
 * Measures one title against one query. Whole words come first, then word
 * starts, and a title that only shares letters inside longer words does not
 * count as a match.
 */
export const matchTitle = (title: string, query: string): TitleMatch => {
  const q = normalizeQuery(query);
  if (!q) return NO_MATCH;
  const t = normalizeQuery(title);
  if (!t) return NO_MATCH;
  const queryWords = q.split(" ");
  const titleWords = t.split(" ");
  // A year narrows a title ("dune 2021"); it never counts as a title word, and
  // a query of only a year answers nothing.
  const matchWords = queryWords.filter((word) => !isYearWord(word));
  if (matchWords.length === 0) return NO_MATCH;

  let exactWords = 0;
  let prefixWords = 0;
  for (const word of matchWords) {
    if (titleWords.includes(word)) {
      exactWords += 1;
      continue;
    }
    // A two-letter start says almost nothing ("it" in "It Follows" is a whole
    // word already), so a word start needs three letters.
    if (
      word.length >= 3 &&
      titleWords.some((candidate) => candidate.startsWith(word))
    ) {
      prefixWords += 1;
    }
  }
  const matchedWords = exactWords + prefixWords;
  const shared = {
    exactWords,
    prefixWords,
    matchedWords,
    queryWords: matchWords.length,
  };

  // The whole query, as typed, in the title.
  if (t === q) return { ...shared, score: 1000, phrase: true };
  if (t.startsWith(q)) return { ...shared, score: 800, phrase: true };
  if (t.includes(q)) return { ...shared, score: 600, phrase: true };

  if (matchedWords < requiredWordHits(matchWords.length)) return NO_MATCH;

  // More matched words first, whole words above word starts. The last number
  // keeps this below every phrase score.
  return {
    ...shared,
    score: 200 + Math.min(exactWords, 6) * 40 + Math.min(prefixWords, 3) * 10,
    phrase: false,
  };
};

/** Score one title for a query. Higher is better; 0 means no match. */
export const scoreTitle = (title: string, query: string): number =>
  matchTitle(title, query).score;

const yearOf = (movie: Movie): string => (movie.year ?? "").toString();

/** Best score of any of the names a title can be known by. */
export const scoreMovie = (
  movie: Movie,
  query: string,
  aliases: string[] = [],
): number => {
  let best = scoreTitle(movie.title, query);
  for (const alias of aliases) {
    best = Math.max(best, scoreTitle(alias, query));
  }
  // A year in the query narrows the same title ("dune 2021").
  const yearMatch = /\b(19|20)\d{2}\b/.exec(query);
  if (yearMatch && best > 0) {
    best += yearOf(movie).startsWith(yearMatch[0]) ? 10 : -5;
  }
  return best;
};

/**
 * Ranks items by score and drops the ones that do not answer the query. Items
 * with the same score keep the order the network gave, so a tie stays stable.
 */
export const rankTitles = <T extends Movie>(
  items: T[],
  query: string,
  aliasesFor: (item: T) => string[] = () => [],
): T[] => {
  const q = normalizeQuery(query);
  if (!q) return items;
  return items
    .map((item) => ({ item, score: scoreMovie(item, q, aliasesFor(item)) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((row) => row.item);
};

/**
 * Keeps every item, but puts titles that carry the query as typed first: an
 * exact title, then a title that starts with the query, then one that holds
 * the query inside it. Every other item stays after them in its old order, so
 * Cues and semantic picks keep their place behind the exact matches.
 */
export const exactFirst = <T extends Movie>(items: T[], query: string): T[] => {
  const q = normalizeQuery(query);
  if (!q) return items;
  return items
    .map((item, index) => {
      const title = typeof item.title === "string" ? item.title : "";
      const t = normalizeQuery(title);
      let tier = 0;
      if (t === q) tier = 3;
      else if (t.startsWith(q)) tier = 2;
      else if (t.includes(q)) tier = 1;
      return { item, index, tier };
    })
    .sort((a, b) => b.tier - a.tier || a.index - b.index)
    .map((row) => row.item);
};

/** True when the query is long enough to send to the network. */
export const isSearchedQuery = (text: string): boolean =>
  normalizeQuery(text).length > 0;

/** How long to wait after the last key before a request goes out. */
export const SEARCH_DEBOUNCE_MS = 300;

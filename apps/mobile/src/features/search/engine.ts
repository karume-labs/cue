import type { Movie } from "@/types/movie";

// One keyword engine for every search bar in the app. It is pure: the screens
// give it items and a query, and it gives back the same items in a useful
// order. The advanced (on-device) engine will replace `rankTitles` and keep
// this contract, so no screen has to change again.

/** Lower case, no accents, one space between words. */
export const normalizeQuery = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const words = (text: string): string[] =>
  normalizeQuery(text).split(" ").filter(Boolean);

/**
 * Score one title for a query. Higher is better; 0 means no match.
 * Exact title beats a title prefix, a prefix beats one word, one word beats a
 * loose "all words appear somewhere in the title".
 */
export const scoreTitle = (title: string, query: string): number => {
  const q = normalizeQuery(query);
  if (!q) return 0;
  const t = normalizeQuery(title);
  if (!t) return 0;
  if (t === q) return 100;
  if (t.startsWith(q)) return 80;
  if (t.includes(q)) return 60;
  const titleWords = words(title);
  const queryWords = words(query);
  let hit = 0;
  for (const word of queryWords) {
    if (titleWords.some((candidate) => candidate.startsWith(word))) hit += 1;
  }
  if (!hit) return 0;
  // Every query word must land somewhere in the title.
  if (hit === queryWords.length) return 20 + hit;
  return 0;
};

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
 * Ranks items by score. Items with a score of 0 are dropped unless the query is
 * empty, in which case the order is the input order.
 */
export const rankTitles = <T extends Movie>(
  items: T[],
  query: string,
  aliasesFor: (item: T) => string[] = () => [],
): T[] => {
  const q = normalizeQuery(query);
  if (!q) return items;
  const scored = items
    .map((item) => ({ item, score: scoreMovie(item, q, aliasesFor(item)) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.map((row) => row.item);
};

/**
 * Ranks items by score, then keeps the items that scored 0 at the end instead
 * of dropping them. The network already picked those titles for the words in
 * the query, so a natural-language search ("film about a heist in space") still
 * shows its answer even when no title matches the words one by one.
 */
export const rankTitlesKeepingRest = <T extends Movie>(
  items: T[],
  query: string,
  aliasesFor: (item: T) => string[] = () => [],
): T[] => {
  const ranked = rankTitles(items, query, aliasesFor);
  if (ranked.length === items.length) return ranked;
  const seen = new Set(ranked.map((item) => item.id));
  return [...ranked, ...items.filter((item) => !seen.has(item.id))];
};

/** True when the query is long enough to send to the network. */
export const isSearchedQuery = (text: string): boolean =>
  normalizeQuery(text).length > 0;

/** How long to wait after the last key before a request goes out. */
export const SEARCH_DEBOUNCE_MS = 300;

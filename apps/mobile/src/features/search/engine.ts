import { normalizeQuery } from "@/features/search/engine-helpers";
import type { Movie } from "@/types/movie";

export {
  matchTitle,
  rankTitles,
  requiredWordHits,
  scoreMovie,
  scoreTitle,
  TitleMatch,
} from "@/features/search/engine-helpers";
export { normalizeQuery };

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

/** How long to wait after the last key before a request goes out. */
export const SEARCH_DEBOUNCE_MS = 300;

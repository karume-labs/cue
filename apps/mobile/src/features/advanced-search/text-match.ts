import { normalizeQuery } from "@/features/search/engine";

// The small matching rules every search bar shares, including the bars that do
// not use the model: one normalisation, word prefixes, and one typo of slack.
// A file name, a source label and a title all go through this.

/** True when b is one edit away from a (a letter added, dropped or changed). */
export const oneEditApart = (a: string, b: string): boolean => {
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

/**
 * True when every word of the query lands in the text, as a whole word, a
 * prefix, or one typo away. An empty query matches everything.
 */
export const matchesText = (haystack: string, query: string): boolean => {
  const q = normalizeQuery(query);
  if (!q) return true;
  const text = normalizeQuery(haystack);
  if (!text) return false;
  if (text.includes(q)) return true;
  const words = text.split(" ").filter(Boolean);
  return q
    .split(" ")
    .every((queryWord) =>
      words.some(
        (word) =>
          word.startsWith(queryWord) ||
          (queryWord.length >= 4 && oneEditApart(word, queryWord)),
      ),
    );
};

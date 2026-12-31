import { normalizeQuery } from "@/features/search/engine";

// What kind of query this is, and what it must never do.
//
// The user asked for one rule above all: a query made of neutral words must not
// return semantic guesses. "episode", "actor", "category", "season 2" and
// "moments" describe the app, not a story, so they are answered by the
// keyword engine alone. The same list keeps episode titles, actor names and
// category names out of the embedded corpus (see index/docs.ts).

const NEUTRAL_WORDS = new Set([
  "a",
  "about",
  "actor",
  "actors",
  "all",
  "an",
  "and",
  "any",
  "anime",
  "best",
  "by",
  "cast",
  "category",
  "categories",
  "moment",
  "moments",
  "episode",
  "episodes",
  "film",
  "films",
  "find",
  "for",
  "from",
  "good",
  "highlight",
  "highlights",
  "in",
  "like",
  "me",
  "moment",
  "moments",
  "movie",
  "movies",
  "my",
  "new",
  "of",
  "on",
  "or",
  "season",
  "seasons",
  "series",
  "show",
  "shows",
  "something",
  "the",
  "title",
  "titles",
  "to",
  "top",
  "with",
]);

export const tokensOf = (text: string): string[] =>
  normalizeQuery(text).split(" ").filter(Boolean);

/** True when every word is a word about the app, not about a story. */
export const isNeutralQuery = (text: string): boolean => {
  const tokens = tokensOf(text);
  if (tokens.length === 0) return true;
  // A bare number ("season 2", "2026") says nothing on its own.
  return tokens.every(
    (token) => NEUTRAL_WORDS.has(token) || /^\d+$/.test(token),
  );
};

/** The words that carry meaning, with the neutral ones removed. */
export const meaningfulTokens = (text: string): string[] =>
  tokensOf(text).filter((token) => !NEUTRAL_WORDS.has(token));

/**
 * A descriptive query is one with enough meaning to ask a language model:
 * three or more words, at least two of them meaningful. Short queries stay with
 * exact and keyword matching, where they are stronger.
 */
export const isDescriptiveQuery = (text: string): boolean => {
  const tokens = tokensOf(text);
  if (tokens.length < 3) return false;
  if (isNeutralQuery(text)) return false;
  return meaningfulTokens(text).length >= 2;
};

/** A query of one or two words: exact and keyword matching lead. */
export const isShortQuery = (text: string): boolean => {
  const tokens = tokensOf(text);
  return tokens.length > 0 && tokens.length <= 2;
};

const LIKE_PATTERN =
  /^(?:something|anything|stuff|shows?|movies?|films?)\s+(?:like|similar to)\s+(.+)$/;

/**
 * "something like the office" names a title. The rest of the query is that
 * title, which is used as a second query vector so the results sit near it.
 */
export const likeTarget = (text: string): string | null => {
  const normalised = normalizeQuery(text);
  const match = LIKE_PATTERN.exec(normalised);
  if (!match) return null;
  const target = match[1].trim();
  return target.length > 0 ? target : null;
};

/** True when the query names a year, which narrows a title rather than a mood. */
export const hasYear = (text: string): boolean => /\b(19|20)\d{2}\b/.test(text);

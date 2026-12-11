import { useEffect, useMemo, useRef, useState } from "react";
import { normalizeQuery, scoreTitle } from "@/features/search/engine";
import type { Movie } from "@/types/movie";
import { readCatalog } from "./index/catalog";
import { openVectorIndex } from "./index/vectorStore";
import { embedText } from "./model/embedder";
import { isDescriptiveQuery, isNeutralQuery, likeTarget } from "./query";
import { fuseRanked, type RankedId, type ScoredId } from "./ranking";
import { useAdvancedSearchStore } from "./state";

// The shared search engine. Every search bar calls this, with its own corpus,
// and gets the same order: exact names first, then keyword and meaning fused
// together. When the model is off, missing or broken, the same call returns the
// keyword order, so no screen needs a second code path.

export interface SearchDoc {
  id: string;
  /** The card to show, when this document is a title. Notes have none. */
  movie?: Movie;
  /** Every name the title answers to: title, English title, aliases. */
  names: string[];
  /** Free text: a highlight note, a description. Matched by word, not by name. */
  text?: string;
}

export interface AdvancedSearchResult {
  /** Ranked ids, best first. */
  ids: string[];
  /** The movies for those ids, in the same order. */
  movies: Movie[];
  /** True when a vector was used for this result. */
  semantic: boolean;
  /** True while the vector is being computed. */
  searching: boolean;
}

const EMPTY: AdvancedSearchResult = {
  ids: [],
  movies: [],
  semantic: false,
  searching: false,
};

/** Exact names and keyword matches, from the corpus alone. */
export const keywordRank = (
  docs: SearchDoc[],
  query: string,
): { exact: string[]; keyword: ScoredId[] } => {
  const q = normalizeQuery(query);
  if (!q) return { exact: [], keyword: [] };
  const exact: { id: string; order: number }[] = [];
  const keyword: ScoredId[] = [];
  const queryWords = q.split(" ").filter(Boolean);
  for (const doc of docs) {
    let best = 0;
    let isExact = false;
    for (const name of doc.names) {
      const score = scoreTitle(name, q);
      if (score > best) best = score;
      if (normalizeQuery(name) === q) isExact = true;
    }
    // Free text (a note) matches by word, and never counts as an exact name.
    if (doc.text) {
      const text = normalizeQuery(doc.text);
      let hits = 0;
      for (const word of queryWords) {
        if (text.includes(word)) hits += 1;
      }
      if (hits > 0) best = Math.max(best, 10 + hits);
    }
    if (isExact) exact.push({ id: doc.id, order: best });
    if (best > 0) keyword.push({ id: doc.id, score: best });
  }
  exact.sort((a, b) => b.order - a.order);
  keyword.sort((a, b) => b.score - a.score);
  return { exact: exact.map((row) => row.id), keyword };
};

const average = (a: Float32Array, b: Float32Array): Float32Array => {
  const out = new Float32Array(Math.min(a.length, b.length));
  for (let i = 0; i < out.length; i++) out[i] = (a[i] + b[i]) / 2;
  return out;
};

/**
 * Cosine hits from the vector index. "something like X" adds X's own vector to
 * the query, so the results sit near the title the user named.
 */
export const semanticRank = async (
  query: string,
  allowed?: Set<string>,
): Promise<ScoredId[]> => {
  const vector = await embedText(query);
  if (!vector) return [];
  let queryVector = vector;
  const target = likeTarget(query);
  if (target) {
    const targetVector = await embedText(target);
    if (targetVector) queryVector = average(vector, targetVector);
  }
  const hits = openVectorIndex().search(queryVector, 40, 0);
  return hits
    .filter((hit) => !allowed || allowed.has(hit.id))
    .map((hit) => ({ id: hit.id, score: hit.score }));
};

export interface RankOptions {
  query: string;
  docs: SearchDoc[];
  hidden?: Set<string>;
  boosts?: Map<string, number>;
  limit?: number;
}

/**
 * The whole order, computed once. Used by the hook and by tests, so the ranking
 * that ships is the ranking that is tested.
 */
export const rankAdvanced = async ({
  query,
  docs,
  hidden,
  boosts,
  limit = 24,
}: RankOptions): Promise<{ ids: string[]; semantic: boolean }> => {
  if (!normalizeQuery(query)) return { ids: [], semantic: false };
  const { exact, keyword } = keywordRank(docs, query);

  // A query of neutral words ("episode", "actor", "category") is answered by
  // the keyword engine alone: the model has nothing to say about the app's own
  // vocabulary, and guessing there is how a search starts to feel wrong.
  const canUseModel = isDescriptiveQuery(query) && !isNeutralQuery(query);
  const semantic = canUseModel
    ? await semanticRank(query, new Set(docs.map((doc) => doc.id)))
    : [];

  const ranked: RankedId[] = fuseRanked({
    exact,
    keyword,
    semantic,
    boosts,
    hidden,
  });
  return {
    ids: ranked.slice(0, limit).map((row) => row.id),
    semantic: semantic.length > 0,
  };
};

/**
 * The hook every search bar uses. `docs` must be memoised by the caller: it is
 * the corpus, and a new array on every render would restart the work.
 */
export const useAdvancedSearch = ({
  query,
  docs,
  hidden,
  boosts,
  limit = 24,
}: RankOptions): AdvancedSearchResult => {
  const status = useAdvancedSearchStore((state) => state.status);
  const sessionBroken = useAdvancedSearchStore((state) => state.sessionBroken);
  const ready = status === "READY" && !sessionBroken;
  const [result, setResult] = useState<AdvancedSearchResult>(EMPTY);
  const requestId = useRef(0);

  const byId = useMemo(() => {
    const map = new Map<string, Movie>();
    for (const doc of docs) {
      if (doc.movie) map.set(doc.id, doc.movie);
    }
    return map;
  }, [docs]);

  useEffect(() => {
    const id = ++requestId.current;
    if (!normalizeQuery(query)) {
      setResult(EMPTY);
      return;
    }
    // Keyword results are shown at once, so typing never waits on the model.
    const { exact, keyword } = keywordRank(docs, query);
    const quick = fuseRanked({ exact, keyword, semantic: [], hidden, boosts });
    setResult({
      ids: quick.slice(0, limit).map((row) => row.id),
      movies: quick
        .slice(0, limit)
        .map((row) => byId.get(row.id))
        .filter((movie): movie is Movie => Boolean(movie)),
      semantic: false,
      searching: ready && isDescriptiveQuery(query),
    });

    if (!ready || !isDescriptiveQuery(query) || isNeutralQuery(query)) return;

    void (async () => {
      const semantic = await semanticRank(
        query,
        new Set(docs.map((doc) => doc.id)),
      );
      // A newer keystroke wins: only the latest query is allowed to paint.
      if (id !== requestId.current) return;
      const fused = fuseRanked({ exact, keyword, semantic, hidden, boosts });
      setResult({
        ids: fused.slice(0, limit).map((row) => row.id),
        movies: fused
          .slice(0, limit)
          .map((row) => byId.get(row.id))
          .filter((movie): movie is Movie => Boolean(movie)),
        semantic: semantic.length > 0,
        searching: false,
      });
    })();
  }, [query, docs, byId, hidden, boosts, limit, ready]);

  return result;
};

/** The corpus of every indexed title, for the main search bar. */
export const useCatalogDocs = (): SearchDoc[] =>
  useMemo(() => {
    const catalog = readCatalog();
    return [...catalog.values()].map((movie) => ({
      id: movie.id,
      movie,
      names: [movie.title, movie.title_english].filter(Boolean),
    }));
  }, []);

/** The corpus for a list of movies the app already holds. */
export const docsFromMovies = (
  movies: Movie[],
  aliasesFor: (movie: Movie) => string[] = () => [],
): SearchDoc[] =>
  movies.map((movie) => ({
    id: movie.id,
    movie,
    names: [movie.title, movie.title_english, ...aliasesFor(movie)].filter(
      Boolean,
    ),
  }));

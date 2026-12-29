import { useEffect, useMemo, useRef, useState } from "react";
import { readCatalog } from "@/features/advanced-search/index/catalog";
import {
  isDescriptiveQuery,
  isNeutralQuery,
} from "@/features/advanced-search/query";
import { fuseRanked } from "@/features/advanced-search/ranking";
import { useAdvancedSearchStore } from "@/features/advanced-search/state";
import {
  keywordRank,
  RankOptions,
  SearchDoc,
  semanticRank,
} from "@/features/advanced-search/use-advanced-search-helpers";
import { normalizeQuery } from "@/features/search/engine";
import type { Movie } from "@/types/movie";

export { rankAdvanced } from "@/features/advanced-search/use-advanced-search-helpers";
export { keywordRank, RankOptions, SearchDoc, semanticRank };

// The shared search engine. Every search bar calls this, with its own corpus,
// and gets the same order: exact names first, then keyword and meaning fused
// together. When the model is off, missing or broken, the same call returns the
// keyword order, so no screen needs a second code path.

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

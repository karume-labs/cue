import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Keyboard } from "react-native";
import {
  useAdvancedSearch,
  useCatalogDocs,
} from "@/features/advanced-search/useAdvancedSearch";
import { useLocalIndex } from "@/features/advanced-search/useLocalIndex";
import { cueKey, placeSearchCues } from "@/features/cues/blend";
import { matchCues, relatedCues } from "@/features/cues/search";
import { useCues } from "@/features/cues/useCues";
import {
  exactFirst,
  isSearchedQuery,
  normalizeQuery,
  rankTitles,
  SEARCH_DEBOUNCE_MS,
} from "@/features/search/engine";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { searchMulti } from "@/services/tmdb/endpoints";
import type { Movie } from "@/types/movie";

interface UseSearchEngineOptions {
  /** The search screen keeps a history and shows Cues; the tab field does not. */
  withCues?: boolean;
  /** Results from the TMDB multi-search. Off for a field that only needs text. */
  withNetwork?: boolean;
}

/**
 * One search engine for the search screen and the tab field. It owns the text,
 * the debounce, the request, the Cue picks and the ranking, so both surfaces
 * behave the same and the on-device engine can drop in behind `rankTitles`.
 */
export const useSearchEngine = ({
  withCues = true,
  withNetwork = true,
}: UseSearchEngineOptions = {}) => {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const handler = setTimeout(
      () => setDebounced(normalizeQuery(query)),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(handler);
  }, [query]);

  const searched = withNetwork && isSearchedQuery(debounced);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["search-multi", debounced],
    queryFn: () => searchMulti(debounced, 1),
    enabled: searched,
    staleTime: 60_000,
  });
  const results: Movie[] = data?.items ?? [];

  const hiddenCues = useAppStore((state) => state.hiddenCues);
  const cuesLevel = useAppStore(
    (state) => state.settings.cuesLevel ?? "standard",
  );
  const { candidates } = useCues();

  const visibleCues = useMemo(
    () => candidates.filter((c) => !hiddenCues.includes(cueKey(c.cue))),
    [candidates, hiddenCues],
  );
  const cuesOff = cuesLevel === "off";

  const matchedCues = useMemo(
    () =>
      withCues && !cuesOff && debounced
        ? matchCues(visibleCues, debounced)
        : [],
    [withCues, cuesOff, visibleCues, debounced],
  );

  const { items, cueIds } = useMemo(() => {
    // A title that shares too little with the query is dropped, not kept at the
    // end of the list: an unrelated card under a search looks like a bad answer.
    // A query that shares nothing with any title shows the empty state instead.
    const ranked = rankTitles(results, debounced);
    if (!withCues) {
      return { items: ranked, cueIds: new Set<string>() };
    }
    const placed = placeSearchCues(ranked, matchedCues, cuesLevel);
    // A pick can also come back from the TMDB search (a Naruto Cue and the
    // Naruto result, for example). The same id is one card, with the badge.
    const seen = new Set<string>();
    const unique = placed.items.filter((movie) => {
      if (seen.has(movie.id)) return false;
      seen.add(movie.id);
      return true;
    });
    return { items: unique, cueIds: placed.cueIds };
  }, [withCues, results, matchedCues, cuesLevel, debounced]);

  const fallbackCues = useMemo(
    () => (withCues ? relatedCues(visibleCues, results[0]?.genres ?? []) : []),
    [withCues, visibleCues, results],
  );

  // Advanced search: the same corpus, ranked by meaning as well as by name.
  // It returns keyword results at once and semantic ones when the model is
  // ready, so this line never delays a keystroke.
  const catalogDocs = useCatalogDocs();
  const advanced = useAdvancedSearch({ query: debounced, docs: catalogDocs });

  // Titles the app already holds, found in JS: a typo, a short name or a title
  // that the network answer missed still shows up.
  const localIndex = useLocalIndex();
  const localHits = useMemo(
    () => (withCues ? localIndex.search(debounced, results) : []),
    [withCues, localIndex, debounced, results],
  );

  // When the model contributed, its order leads behind the exact matches: it
  // is the only list that understood a description. The network answer follows,
  // without duplicates. An exact title or word match always stays on top.
  const finalItems = useMemo(() => {
    if (!advanced.semantic || advanced.movies.length === 0) {
      return exactFirst(items, debounced);
    }
    const seen = new Set<string>();
    const merged: Movie[] = [];
    for (const movie of advanced.movies) {
      if (seen.has(movie.id)) continue;
      seen.add(movie.id);
      merged.push(movie);
    }
    for (const movie of items) {
      if (seen.has(movie.id)) continue;
      seen.add(movie.id);
      merged.push(movie);
    }
    return exactFirst(merged, debounced);
  }, [items, advanced.semantic, advanced.movies, debounced]);

  const submit = () => {
    if (query.trim()) useAppStore.getState().addRecentSearch(query);
    Keyboard.dismiss();
  };

  const clear = useCallback(() => {
    setQuery("");
    setDebounced("");
  }, []);

  return {
    query,
    setQuery,
    debounced,
    searched,
    results: finalItems,
    cueIds,
    localHits,
    fallbackCues,
    isLoading: searched && isLoading,
    isError,
    refetch,
    submit,
    clear,
    cuesOff,
    cuesLevel,
  };
};

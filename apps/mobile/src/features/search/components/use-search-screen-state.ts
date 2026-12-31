import { useMemo, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useDiscoverMoviesInfiniteQuery,
  useKeywordSearchQuery,
} from "@/features/discover/services/queries";
import { useSearchResults } from "@/features/search/components/use-search-results";
import {
  DEFAULT_SEARCH_FILTERS,
  type SearchFilters,
} from "@/features/search/search-filters";
import { useSearchEngine } from "@/features/search/use-search-engine";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { useResponsive } from "@/lib/responsive";

export const useSearchScreenState = () => {
  const insets = useSafeAreaInsets();
  const { sideRail } = useResponsive();
  const search = useSearchEngine();
  const { query, setQuery, debounced } = search;
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_SEARCH_FILTERS);
  const history = useAppStore((state) => state.searchHistory);
  const addSearchToHistory = useAppStore((state) => state.addSearchToHistory);
  const clearSearchHistory = useAppStore((state) => state.clearSearchHistory);

  const {
    data,
    isLoading,
    isPending,
    isError,
    error,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useDiscoverMoviesInfiniteQuery(debounced, undefined);
  const { data: keywordData } = useKeywordSearchQuery(
    debounced,
    debounced.length > 0,
  );
  const movies = useMemo(
    () => data?.pages.flatMap((page) => page.data.movies ?? []) ?? [],
    [data],
  );
  const { results } = useSearchResults(debounced, movies, keywordData, filters);

  const submit = () => {
    const text = (debounced || query).trim();
    if (!text) return;
    addSearchToHistory(text);
  };

  const runHistoryItem = (item: string) => {
    setQuery(item);
    addSearchToHistory(item);
  };

  const searching = debounced.length > 0;
  return {
    clearSearchHistory,
    error,
    fetchNextPage,
    filters,
    hasNextPage,
    history,
    insets,
    isError,
    isFetchingNextPage,
    isLoading,
    isPending,
    isRefetching,
    query,
    refetch,
    results,
    runHistoryItem,
    searching,
    setFilters,
    setQuery,
    sideRail,
    submit,
  };
};

import { usePathname } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { useStickyActiveList } from "@/components/ui/StickyActiveItem";
import {
  useDiscoverMoviesInfiniteQuery,
  useTrendingQuery,
} from "@/features/discover/services/queries";
import { useSearchEngine } from "@/features/search/use-search-engine";
import { selectDownloadStatesSignature } from "@/features/shared/store/selectors";
import { useAppStore } from "@/features/shared/store/use-app-store";
import type { FilterState } from "@/lib/filtering";
import { applyFilters, DEFAULT_FILTERS } from "@/lib/filtering";
import { useOnboardingStore } from "@/stores/onboarding-store";

export const useDiscoverScreenStatePart = () => {
  // The shared engine, without the Cues or network work the grid already
  // does: the field only needs the text and the settled query.
  const search = useSearchEngine();
  const { query, setQuery, clear: clearSearch } = search;
  const debouncedQuery = search.debounced;
  const pathname = usePathname();

  // Picking a result opens a media or player screen. Clear the search state
  // then, so the user comes back to an empty search bar and the full home
  // list instead of the old query and results.
  useEffect(() => {
    if (pathname === "/discover") return;
    clearSearch();
  }, [pathname, clearSearch]);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  // Default the genre to the user's first onboarding interest, but let the
  // chips switch it live (server-side filtering via the discover query).
  const { preferences } = useOnboardingStore();
  const [genre, setGenre] = useState<string | undefined>(
    () => preferences[0] || undefined,
  );
  // The active genre chip stays in view while the header row scrolls.
  const stickyGenres = useStickyActiveList("horizontal", {
    inset: 0,
    surface: "background",
  });

  const {
    data,
    isLoading,
    // True until the first page is in hand. `isLoading` alone can be false
    // while the saved cache is still loading, which left the area under the
    // chips blank on a cold start.
    isPending,
    isError,
    error,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useDiscoverMoviesInfiniteQuery(debouncedQuery, genre);
  const movies = useMemo(
    () => data?.pages.flatMap((page) => page.data.movies ?? []) ?? [],
    [data],
  );
  // A state signature, not the whole downloads map: a progress tick must not
  // re-render and re-filter the whole grid.
  const downloadsSignature = useAppStore(selectDownloadStatesSignature);
  const likedShows = useAppStore((state) => state.likedShows);

  const {
    data: trendingMovies,
    isLoading: isTrendingLoading,
    isPending: isTrendingPending,
  } = useTrendingQuery();

  const filteredMovies = useMemo(() => {
    void downloadsSignature;
    // A search is ordered by relevance, never by the default rating sort:
    // "Rio" must come before "Rio Bravo" and "That Man from Rio".
    const activeFilters = debouncedQuery
      ? { ...filters, sortBy: "rating" as const }
      : filters;
    return applyFilters(
      movies,
      activeFilters,
      useAppStore.getState().downloads,
    );
  }, [movies, filters, downloadsSignature, debouncedQuery]);

  // A description ("funny cop show") is answered by the on-device index first,
  // then by the network list. With the feature off this is an empty list and
  // the grid is exactly what it was.
  return {
    query,
    setQuery,
    debouncedQuery,
    setFilters,
    genre,
    setGenre,
    stickyGenres,
    isLoading,
    isPending,
    isError,
    error,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    movies,
    likedShows,
    trendingMovies,
    isTrendingLoading,
    isTrendingPending,
    filteredMovies,
  };
};

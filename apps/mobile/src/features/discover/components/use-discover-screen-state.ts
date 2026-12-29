import { useMemo } from "react";
import {
  useAdvancedSearch,
  useCatalogDocs,
} from "@/features/advanced-search/use-advanced-search";
import { useCueRow } from "@/features/cues/use-cues";
import { useDiscoverScreenStatePart } from "@/features/discover/components/use-use-discover-screen-state-part";
import { AVAILABLE_TAGS } from "@/features/onboarding/components/TagSelectionSlide";
import { exactFirst, rankTitles } from "@/features/search/engine";

export const GENRE_CHIPS = [
  { id: "All", label: "All" },
  ...AVAILABLE_TAGS.map((tag) => ({ id: tag.id, label: tag.label })),
];

export const useDiscoverScreenState = () => {
  const useDiscoverScreenStatePartResult = useDiscoverScreenStatePart();
  const { query, setQuery, debouncedQuery } = useDiscoverScreenStatePartResult;
  const { setFilters, genre, setGenre } = useDiscoverScreenStatePartResult;
  const { stickyGenres, isLoading, isPending } =
    useDiscoverScreenStatePartResult;
  const { isError, error, refetch } = useDiscoverScreenStatePartResult;
  const { isRefetching, fetchNextPage, hasNextPage } =
    useDiscoverScreenStatePartResult;
  const { isFetchingNextPage, movies, likedShows } =
    useDiscoverScreenStatePartResult;
  const { trendingMovies, isTrendingLoading, isTrendingPending } =
    useDiscoverScreenStatePartResult;
  const { filteredMovies } = useDiscoverScreenStatePartResult;
  const catalogDocs = useCatalogDocs();
  const advanced = useAdvancedSearch({
    query: debouncedQuery,
    docs: catalogDocs,
  });
  const gridMovies = useMemo(() => {
    if (!debouncedQuery) {
      if (!advanced.semantic || advanced.movies.length === 0) {
        return filteredMovies;
      }
      const seen = new Set(advanced.movies.map((movie) => movie.id));
      return [
        ...advanced.movies,
        ...filteredMovies.filter((movie) => !seen.has(movie.id)),
      ];
    }
    // During a search, drop network titles that do not answer the query and
    // put the exact title and word matches first.
    const ranked = rankTitles(filteredMovies, debouncedQuery);
    const keyword = exactFirst(ranked, debouncedQuery);
    if (!advanced.semantic || advanced.movies.length === 0) return keyword;
    const seen = new Set(advanced.movies.map((movie) => movie.id));
    return exactFirst(
      [...advanced.movies, ...keyword.filter((movie) => !seen.has(movie.id))],
      debouncedQuery,
    );
  }, [advanced.semantic, advanced.movies, filteredMovies, debouncedQuery]);

  // J2/J3: Cues take fixed slots in the grid and in the trending row. During a
  // search the grid stays pure: Cue picks must not push an exact match down.
  const rowBlend = useCueRow(gridMovies);
  const gridBlend = useMemo(
    () =>
      debouncedQuery ? { items: gridMovies, cues: rowBlend.cues } : rowBlend,
    [debouncedQuery, gridMovies, rowBlend],
  );
  const trendingBlend = useCueRow(trendingMovies ?? []);
  return {
    debouncedQuery,
    error,
    fetchNextPage,
    genre,
    gridBlend,
    hasNextPage,
    isError,
    isFetchingNextPage,
    isLoading,
    isPending,
    isRefetching,
    isTrendingLoading,
    isTrendingPending,
    likedShows,
    movies,
    query,
    refetch,
    setFilters,
    setGenre,
    setQuery,
    stickyGenres,
    trendingBlend,
  };
};

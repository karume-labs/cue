import { router, usePathname } from "expo-router";
import { History as HistoryIcon } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BrowseMoviesGrid from "@/components/core/BrowseMoviesGrid";
import CueLogo from "@/components/core/CueLogo";
import FilterBottomSheetButton from "@/components/core/FilterBottomSheetButton";
import MediaRow from "@/components/core/MediaRow";

import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  useAdvancedSearch,
  useCatalogDocs,
} from "@/features/advanced-search/useAdvancedSearch";
import { CuesSection } from "@/features/cues/components/CuesSection";
import { useCueRow } from "@/features/cues/useCues";
import ContinueWatchingCarousel from "@/features/discover/components/ContinueWatchingCarousel";
import StarRepoNudge from "@/features/discover/components/StarRepoNudge";
import {
  useDiscoverMoviesInfiniteQuery,
  useTrendingQuery,
} from "@/features/discover/services/queries";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import ScreenTip from "@/features/onboarding/components/ScreenTip";
import { AVAILABLE_TAGS } from "@/features/onboarding/components/TagSelectionSlide";
import { exactFirst, rankTitles } from "@/features/search/engine";
import SearchField from "@/features/search/SearchField";
import { useSearchEngine } from "@/features/search/useSearchEngine";
import { selectDownloadStatesSignature } from "@/features/shared/store/selectors";
import { useAppStore } from "@/features/shared/store/useAppStore";
import {
  applyFilters,
  DEFAULT_FILTERS,
  type FilterState,
} from "@/lib/filtering";
import { useOnboardingStore } from "@/stores/onboardingStore";

const GENRE_CHIPS = [
  { id: "All", label: "All" },
  ...AVAILABLE_TAGS.map((tag) => ({ id: tag.id, label: tag.label })),
];

const DiscoverScreen = () => {
  // The same engine as the search screen, without the Cues work the grid
  // already does: the field only needs the text and the settled query.
  const search = useSearchEngine({ withCues: false, withNetwork: false });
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

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-background">
      <View className="flex-row items-center gap-3 pt-3 px-4">
        <CueLogo size={32} />
        <SearchField value={query} onChangeText={setQuery} />
        <HelpTouchable
          help={HELP.discoverHistory}
          onPress={() => router.push("/history")}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Watch history"
          className="bg-card size-12 rounded-md border border-border items-center justify-center"
        >
          <Icon as={HistoryIcon} className="text-foreground" size={18} />
        </HelpTouchable>
        <FilterBottomSheetButton onFilterChange={setFilters} />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="grow-0 shrink-0 py-3"
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
      >
        {GENRE_CHIPS.map((chip) => {
          const selected =
            (genre === undefined && chip.id === "All") || genre === chip.id;
          return (
            <Badge
              key={chip.id}
              asChild
              variant={selected ? "default" : "outline"}
              className={`min-h-9 rounded-xs px-4 justify-center ${selected ? "bg-primary border-primary" : "bg-card border-border/50"}`}
            >
              <TouchableOpacity
                onPress={() =>
                  setGenre(chip.id === "All" ? undefined : chip.id)
                }
                activeOpacity={0.7}
              >
                <Text
                  className={`text-[13px] leading-[18px] font-semibold ${selected ? "text-primary-foreground" : "text-foreground"}`}
                >
                  {chip.label.replace(/^[^\p{L}]+/u, "")}
                </Text>
              </TouchableOpacity>
            </Badge>
          );
        })}
      </ScrollView>

      <BrowseMoviesGrid
        movies={gridBlend.items}
        isLoading={
          // The skeletons must be the first thing Home draws: while the saved
          // list is still loading the grid is empty, so an empty-body frame
          // looked like a long splash. A real empty search keeps its message.
          isLoading ||
          isPending ||
          (movies.length === 0 && !isError && !debouncedQuery)
        }
        isError={isError}
        errorMessage={(error as Error)?.message}
        onRetry={refetch}
        onLoadMore={() => {
          if (hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
          }
        }}
        isFetchingNextPage={isFetchingNextPage}
        refreshing={isRefetching}
        onRefresh={refetch}
        cueIds={gridBlend.cues}
        Header={
          <>
            {!debouncedQuery && <StarRepoNudge />}
            <ContinueWatchingCarousel />
            {!debouncedQuery && <CuesSection />}
            {!debouncedQuery && (
              <MediaRow
                title="Trending Now"
                movies={trendingBlend.items}
                loading={isTrendingLoading || isTrendingPending}
                cueIds={trendingBlend.cues}
              />
            )}
          </>
        }
      />
      <ScreenTip tipId="home" path="/discover" />
    </SafeAreaView>
  );
};

export default DiscoverScreen;

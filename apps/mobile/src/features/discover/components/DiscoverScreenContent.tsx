import { SafeAreaView } from "react-native-safe-area-context";
import { BrowseMoviesGrid } from "@/components/core/BrowseMoviesGrid";
import { MediaRow } from "@/components/core/MediaRow";
import { CuesSection } from "@/features/cues/components/CuesSection";
import { ContinueWatchingCarousel } from "@/features/discover/components/ContinueWatchingCarousel";
import { DiscoverScreenContentPart2 } from "@/features/discover/components/DiscoverScreenContentPart2";
import { StarRepoNudge } from "@/features/discover/components/StarRepoNudge";
import type { useDiscoverScreenState } from "@/features/discover/components/use-discover-screen-state";
import { ScreenTip } from "@/features/onboarding/components/ScreenTip";
import { router } from "@/lib/navigation";

interface DiscoverScreenContentProps {
  state: ReturnType<typeof useDiscoverScreenState>;
}

export const DiscoverScreenContent = ({
  state,
}: DiscoverScreenContentProps) => {
  const {
    debouncedQuery,
    error,
    fetchNextPage,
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
    refetch,
    trendingBlend,
  } = state;
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      className="flex-1 bg-background"
    >
      <DiscoverScreenContentPart2 state={state} />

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
            {!debouncedQuery && likedShows.length > 0 && (
              <MediaRow
                title="Liked Shows"
                movies={likedShows}
                onSeeAll={() => router.push("/liked")}
              />
            )}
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

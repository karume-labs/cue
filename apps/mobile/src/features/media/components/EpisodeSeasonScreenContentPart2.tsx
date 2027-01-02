import { ScrollView, View } from "react-native";
import { ScrollEndView } from "@/components/layout/ScrollEndView";
import { Text } from "@/components/ui/Text";
import { EpisodesSearchToolbar } from "@/features/media/components/EpisodesSearchToolbar";
import { OpenSourcesButton } from "@/features/media/components/OpenSourcesButton";
import { SeasonEpisodesSection } from "@/features/media/components/SeasonEpisodesSection";
import type { useEpisodeSeasonScreenState } from "@/features/media/components/use-episode-season-screen-state";

interface EpisodeSeasonScreenContentPart2Props {
  state: ReturnType<typeof useEpisodeSeasonScreenState>;
}

export const EpisodeSeasonScreenContentPart2 = ({
  state,
}: EpisodeSeasonScreenContentPart2Props) => {
  const {
    episodes,
    episodesRef,
    getScrollY,
    handlePlay,
    insets,
    isError,
    isLoading,
    listLoading,
    loadingEpisode,
    movie,
    scrollRef,
    scrollToY,
    scrollY,
    searching,
    searchQuery,
    season,
    setEpisodeCount,
    setSearchQuery,
    setSortBy,
    setStatus,
    sortBy,
    status,
  } = state;
  return (
    <>
      {isLoading ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingTop: 12,
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + 24,
          }}
          scrollEnabled={false}
          showsVerticalScrollIndicator={false}
        >
          <EpisodesSearchToolbar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortBy={sortBy}
            onSortChange={setSortBy}
            status={status}
            onStatusChange={setStatus}
          />
          <SeasonEpisodesSection
            movie={movie ?? null}
            season={season}
            episodes={undefined}
            isLoading
            loadingEpisode={null}
            onPlayEpisode={() => {}}
            searchQuery={searchQuery}
            sortBy={sortBy}
            status={status}
          />
        </ScrollView>
      ) : isError || (!searching && (!episodes || episodes.length === 0)) ? (
        <View className="flex-1 items-center justify-center px-8 gap-2">
          <Text className="text-foreground font-bold text-[17px] leading-[24px]">
            No episode info
          </Text>
          <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
            TMDB didn't return episode metadata for Season {season}. The Sources
            screen still lists this season's torrents.
          </Text>
          {movie && (
            <OpenSourcesButton movie={movie} season={season} className="mt-3" />
          )}
        </View>
      ) : (
        <ScrollEndView
          ref={scrollRef}
          onScroll={(event) => {
            scrollY.current = event.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={16}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingTop: 12,
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + 24,
          }}
          stickyHeaderIndices={[0]}
          showsVerticalScrollIndicator={false}
        >
          <View className="-mx-5 -mt-3 border-b border-border/40 bg-background px-5 pt-3 pb-1">
            <EpisodesSearchToolbar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              sortBy={sortBy}
              onSortChange={setSortBy}
              status={status}
              onStatusChange={setStatus}
            />
          </View>
          <SeasonEpisodesSection
            ref={episodesRef}
            movie={movie ?? null}
            season={season}
            episodes={episodes}
            isLoading={listLoading}
            loadingEpisode={loadingEpisode}
            onPlayEpisode={(episode) => handlePlay(episode)}
            searchQuery={searchQuery}
            showSeasonBadge={searching}
            sortBy={sortBy}
            status={status}
            onEpisodeCountChange={setEpisodeCount}
            getScrollY={getScrollY}
            scrollToY={scrollToY}
          />
        </ScrollEndView>
      )}
    </>
  );
};

import { ScrollView, View } from "react-native";
import { ScrollEndView } from "@/components/layout/ScrollEndView";
import { Text } from "@/components/ui/Text";
import { EpisodesSearchToolbar } from "@/features/media/components/EpisodesSearchToolbar";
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
    loadingEpisode,
    movie,
    scrollRef,
    scrollToY,
    scrollY,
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
      ) : isError || !episodes || episodes.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8 gap-2">
          <Text className="text-foreground font-bold text-[17px] leading-[24px]">
            No episode info
          </Text>
          <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
            TMDB didn't return episode metadata for Season {season}. The Sources
            screen still lists this season's torrents.
          </Text>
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
            ref={episodesRef}
            movie={movie ?? null}
            season={season}
            episodes={episodes}
            isLoading={false}
            loadingEpisode={loadingEpisode}
            onPlayEpisode={(episode) => handlePlay(episode)}
            searchQuery={searchQuery}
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

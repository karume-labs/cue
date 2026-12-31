import { View } from "react-native";
import { Text } from "@/components/ui/Text";
import { EpisodeRow } from "@/features/media/components/EpisodeRow";
import { EpisodesSearchToolbar } from "@/features/media/components/EpisodesSearchToolbar";
import { EpisodeRowSkeleton } from "@/features/media/components/SeasonEpisodesSection";
import {
  episodeKeyOf,
  episodeSeasonOf,
  episodeWatchedToast,
} from "@/features/media/components/season-episode-helpers";
import { watchKeyFor } from "@/features/media/services/pick-source/next-episode";
import type { useEpisodesSheetState } from "@/features/player/components/EpisodesSheetState";
import { toast } from "@/features/shared/store/toast-store";

interface EpisodesSheetContentPart2Props {
  state: ReturnType<typeof useEpisodesSheetState>;
}

export const EpisodesSheetContentPart2 = ({
  state,
}: EpisodesSheetContentPart2Props) => {
  const {
    actionsSheetRef,
    activeSeason,
    downloadingEpisode,
    episodes,
    isLoading,
    isWatched,
    mediaId,
    movie,
    pick,
    picking,
    progressFor,
    rows,
    scrubber,
    searching,
    searchQuery,
    setActionEpisode,
    setRailTop,
    setSearchQuery,
    setSortBy,
    setStatus,
    setWatched,
    sortBy,
    status,
  } = state;
  return (
    <>
      {(isLoading || (episodes && episodes.length > 0)) && (
        <View className="px-6">
          <EpisodesSearchToolbar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortBy={sortBy}
            onSortChange={setSortBy}
            status={status}
            onStatusChange={setStatus}
          />
        </View>
      )}

      {isLoading ? (
        <View className="px-6">
          {[0, 1, 2, 3, 4, 5].map((id) => (
            <EpisodeRowSkeleton key={`sheet-sk-${id}`} />
          ))}
        </View>
      ) : rows.length === 0 ? (
        <View className="items-center px-6 py-10 gap-2">
          <Text className="text-foreground font-bold text-[17px] leading-[24px]">
            {searchQuery ? "No matching episodes" : "No episode info"}
          </Text>
          <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
            {searchQuery
              ? `Nothing matches "${searchQuery}". Clear the search to see the season.`
              : `TMDB did not return episodes for Season ${activeSeason}. You can still pick a source from the full list.`}
          </Text>
        </View>
      ) : (
        <View
          ref={scrubber.listRef}
          onLayout={(event) => {
            scrubber.onListLayout(event);
            // The rail starts under the header and toolbar; layout.y is
            // the row block's offset in the sheet's scroll content.
            setRailTop(event.nativeEvent.layout.y);
          }}
          className="px-6"
        >
          {rows.map((episode, index) => {
            const episodeSeason = episodeSeasonOf(episode, activeSeason);
            const episodeKey = episodeKeyOf(episode, activeSeason);
            return (
              <View
                key={`${episodeSeason}-${episode.id}`}
                onLayout={(event) => scrubber.onRowLayout(index, event)}
              >
                <EpisodeRow
                  episode={episode}
                  loading={picking === episodeKey}
                  downloading={downloadingEpisode === episodeKey}
                  progress={progressFor(episode)}
                  watched={isWatched(episode)}
                  showSeason={searching}
                  onPlay={() => pick(episode)}
                  onMore={() => {
                    setActionEpisode(episode);
                    actionsSheetRef.current?.present();
                  }}
                  onToggleWatched={() => {
                    const next = !isWatched(episode);
                    setWatched(
                      watchKeyFor(
                        mediaId,
                        episodeSeason,
                        episode.episodeNumber,
                      ),
                      next,
                      movie,
                      (episode.runtime > 0
                        ? episode.runtime
                        : (movie.runtime ?? 0)) * 60,
                    );
                    toast(
                      episodeWatchedToast(
                        episode,
                        activeSeason,
                        searching,
                        next,
                      ),
                      "success",
                    );
                  }}
                />
              </View>
            );
          })}
        </View>
      )}
    </>
  );
};

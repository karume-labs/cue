import { View } from "react-native";
import { Text } from "@/components/ui/Text";
import { EpisodeRow } from "@/features/media/components/EpisodeRow";
import type { useSeasonEpisodesSectionState } from "@/features/media/components/SeasonEpisodesSectionState";
import { watchKeyFor } from "@/features/media/services/pick-source/next-episode";
import { hasAired } from "@/features/media/utils/release";
import { toast } from "@/features/shared/store/toast-store";

interface SeasonEpisodesSectionContentPart2Props {
  state: ReturnType<typeof useSeasonEpisodesSectionState>;
}

export const SeasonEpisodesSectionContentPart2 = ({
  state,
}: SeasonEpisodesSectionContentPart2Props) => {
  const {
    clearHighlight,
    hasMore,
    highlightedEpisode,
    isWatched,
    loadingDownloadEpisode,
    loadingEpisode,
    mediaId,
    movie,
    onPlayEpisode,
    openActions,
    processedEpisodes,
    progressFor,
    revealTarget,
    runtimeSecondsFor,
    scrubber,
    searchQuery,
    season,
    setWatched,
    status,
    targetEpisode,
    targetRowRef,
    visibleEpisodes,
  } = state;
  return (
    <>
      <View ref={scrubber.listRef} onLayout={scrubber.onListLayout}>
        {visibleEpisodes.map((episode, index) => {
          // An episode whose air date is in the future has no source to play or
          // download, so its row offers only the date.
          const aired = hasAired(episode.airDate);
          const isTarget = targetEpisode?.episode === episode.episodeNumber;
          const isHighlighted = highlightedEpisode === episode.episodeNumber;
          return (
            <View
              key={String(episode.id)}
              ref={isTarget ? targetRowRef : undefined}
              onLayout={(event) => {
                scrubber.onRowLayout(index, event);
                if (isTarget) revealTarget();
              }}
            >
              <EpisodeRow
                episode={episode}
                highlighted={isHighlighted}
                onFlashEnd={
                  isHighlighted
                    ? () => clearHighlight(episode.episodeNumber)
                    : undefined
                }
                loading={loadingEpisode === episode.episodeNumber}
                downloading={loadingDownloadEpisode === episode.episodeNumber}
                progress={progressFor(episode)}
                onPlay={() => onPlayEpisode(episode)}
                onMore={() => openActions(episode)}
                watched={isWatched(episode)}
                notAired={!aired}
                onToggleWatched={
                  mediaId
                    ? () => {
                        const next = !isWatched(episode);
                        setWatched(
                          watchKeyFor(mediaId, season, episode.episodeNumber),
                          next,
                          movie ?? undefined,
                          runtimeSecondsFor(episode),
                        );
                        toast(
                          next
                            ? `Episode ${episode.episodeNumber} marked watched.`
                            : `Episode ${episode.episodeNumber} marked unwatched.`,
                          "success",
                        );
                      }
                    : undefined
                }
              />
            </View>
          );
        })}
      </View>

      {!hasMore && processedEpisodes.length > 0 ? (
        <View className="py-4 items-center">
          <Text className="text-muted-foreground text-[13px] leading-[18px]">
            {processedEpisodes.length} episodes
          </Text>
        </View>
      ) : null}

      {processedEpisodes.length === 0 && (searchQuery || status !== "all") ? (
        <View className="items-center py-10 px-8">
          <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
            {searchQuery
              ? `No episodes match "${searchQuery}"`
              : status === "watched"
                ? "No watched episodes in this season"
                : "No unwatched episodes in this season"}
          </Text>
        </View>
      ) : null}
    </>
  );
};

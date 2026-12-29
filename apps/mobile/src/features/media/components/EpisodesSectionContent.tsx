import { Text, TouchableOpacity, View } from "react-native";
import { EpisodesSearchToolbar } from "@/features/media/components/EpisodesSearchToolbar";
import { SeasonEpisodesSection } from "@/features/media/components/SeasonEpisodesSection";
import { SeasonPicker } from "@/features/media/components/SeasonPicker";
import type { useEpisodesSectionState } from "@/features/media/components/use-episodes-section-state";
import { watchKeyFor } from "@/features/media/services/pick-source/next-episode";
import { toast } from "@/features/shared/store/toast-store";

interface EpisodesSectionContentProps {
  state: ReturnType<typeof useEpisodesSectionState>;
}

export const EpisodesSectionContent = ({
  state,
}: EpisodesSectionContentProps) => {
  const {
    activeSeason,
    episodeList,
    episodes,
    episodesLoading,
    getScrollY,
    loadingDownloadEpisode,
    loadingEpisode,
    movie,
    onDownloadEpisode,
    onEpisodeCountChange,
    onOpenSources,
    onPlayEpisode,
    onRevealEpisode,
    onScrubRange,
    onSelectSeason,
    ref,
    scrollToY,
    searchQuery,
    seasons,
    setSearchQuery,
    setSortBy,
    setStatus,
    setWatched,
    showToolbar,
    sortBy,
    status,
    targetEpisode,
    watchHistory,
    watchedSeasons,
  } = state;
  return (
    <View className="mb-8">
      <Text className="text-[17px] leading-[24px] font-bold text-foreground mb-3">
        Seasons
      </Text>
      <SeasonPicker
        seasons={seasons}
        activeSeason={activeSeason}
        watchedSeasons={watchedSeasons}
        onSelect={onSelectSeason}
      />
      <View className="flex-row items-center justify-between mt-4 mb-4">
        <Text className="text-[17px] leading-[24px] font-bold text-foreground">
          Episodes
        </Text>
        {episodeList.length > 0 && (
          <TouchableOpacity
            onPress={() => {
              const mediaId = `${movie.mediaType}:${movie.tmdbId}`;
              const season = activeSeason ?? seasons[0];
              const allWatched = episodeList.every(
                (ep) =>
                  (watchHistory[watchKeyFor(mediaId, season, ep.episodeNumber)]
                    ?.currentTime ?? 0) > 0,
              );
              for (const ep of episodeList) {
                setWatched(
                  watchKeyFor(mediaId, season, ep.episodeNumber),
                  !allWatched,
                  movie,
                  (ep.runtime > 0 ? ep.runtime : movie.runtime) * 60,
                );
              }
              toast(
                allWatched
                  ? `Season ${season} marked unwatched.`
                  : `Season ${season} marked watched.`,
                "success",
              );
            }}
            className="min-h-9 px-4 justify-center bg-muted border border-border/60 rounded-xs"
          >
            <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
              {episodeList.every(
                (ep) =>
                  (watchHistory[
                    watchKeyFor(
                      `${movie.mediaType}:${movie.tmdbId}`,
                      activeSeason ?? seasons[0],
                      ep.episodeNumber,
                    )
                  ]?.currentTime ?? 0) > 0,
              )
                ? "Mark season unwatched"
                : "Mark season watched"}
            </Text>
          </TouchableOpacity>
        )}
      </View>
      {showToolbar && (
        <EpisodesSearchToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortBy={sortBy}
          onSortChange={setSortBy}
          status={status}
          onStatusChange={setStatus}
        />
      )}
      <SeasonEpisodesSection
        ref={ref}
        movie={movie}
        season={activeSeason ?? seasons[0]}
        episodes={episodes}
        isLoading={episodesLoading}
        loadingEpisode={loadingEpisode}
        loadingDownloadEpisode={loadingDownloadEpisode}
        onPlayEpisode={(episode) =>
          onPlayEpisode(activeSeason ?? seasons[0], episode.episodeNumber)
        }
        onDownloadEpisode={onDownloadEpisode}
        onOpenSources={onOpenSources}
        searchQuery={searchQuery}
        sortBy={sortBy}
        status={status}
        targetEpisode={targetEpisode}
        onRevealEpisode={onRevealEpisode}
        onEpisodeCountChange={onEpisodeCountChange}
        getScrollY={getScrollY}
        scrollToY={scrollToY}
        onScrubRange={onScrubRange}
      />
    </View>
  );
};

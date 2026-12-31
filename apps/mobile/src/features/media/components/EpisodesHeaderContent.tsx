import { Text, TouchableOpacity, View } from "react-native";
import { EpisodesSearchToolbar } from "@/features/media/components/EpisodesSearchToolbar";
import { SeasonPicker } from "@/features/media/components/SeasonPicker";
import type { useEpisodesSectionState } from "@/features/media/components/use-episodes-section-state";
import { watchKeyFor } from "@/features/media/services/pick-source/next-episode";
import { toast } from "@/features/shared/store/toast-store";

interface EpisodesHeaderContentProps {
  state: ReturnType<typeof useEpisodesSectionState>;
}

// Season picker, episode list title and the search/filter bar. It sticks under
// the back button while the episode list scrolls, so none of these controls
// need a scroll back to the top.
export const EpisodesHeaderContent = ({
  state,
}: EpisodesHeaderContentProps) => {
  const {
    activeSeason,
    episodeList,
    movie,
    onSelectSeason,
    searchQuery,
    seasons,
    setSearchQuery,
    setSortBy,
    setStatus,
    setWatched,
    showToolbar,
    sortBy,
    status,
    watchHistory,
    watchedSeasons,
  } = state;
  const mediaId = `${movie.mediaType}:${movie.tmdbId}`;
  const season = activeSeason ?? seasons[0];
  const allWatched =
    episodeList.length > 0 &&
    episodeList.every(
      (ep) =>
        (watchHistory[watchKeyFor(mediaId, season, ep.episodeNumber)]
          ?.currentTime ?? 0) > 0,
    );
  const toggleSeasonWatched = () => {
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
  };
  return (
    <View>
      <SeasonPicker
        seasons={seasons}
        activeSeason={activeSeason}
        watchedSeasons={watchedSeasons}
        onSelect={onSelectSeason}
      />
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-[17px] leading-[24px] font-bold text-foreground">
          Episodes
        </Text>
        {episodeList.length > 0 && (
          <TouchableOpacity
            onPress={toggleSeasonWatched}
            accessibilityRole="button"
            accessibilityLabel={
              allWatched ? "Mark season unwatched" : "Mark season watched"
            }
            className="min-h-9 px-4 justify-center bg-muted border border-border/60 rounded-xs"
          >
            <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
              {allWatched ? "Mark season unwatched" : "Mark season watched"}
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
    </View>
  );
};

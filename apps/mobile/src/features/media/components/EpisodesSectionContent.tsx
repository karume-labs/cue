import { useState } from "react";
import { type LayoutChangeEvent, View } from "react-native";
import { EpisodesStickyHeader } from "@/features/media/components/EpisodesStickyHeader";
import { SeasonEpisodesSection } from "@/features/media/components/SeasonEpisodesSection";
import { episodeSeasonOf } from "@/features/media/components/season-episode-helpers";
import type { useEpisodesSectionState } from "@/features/media/components/use-episodes-section-state";

interface EpisodesSectionContentProps {
  state: ReturnType<typeof useEpisodesSectionState>;
}

export const EpisodesSectionContent = ({
  state,
}: EpisodesSectionContentProps) => {
  const {
    activeSeason,
    allSeasonsSearch,
    getScrollY,
    listEpisodes,
    listLoading,
    loadingDownloadEpisode,
    loadingEpisode,
    movie,
    onDownloadEpisode,
    onEpisodeCountChange,
    onOpenSources,
    onPlayEpisode,
    onRevealEpisode,
    onScrubRange,
    ref,
    scrollToY,
    searchQuery,
    seasons,
    sortBy,
    status,
    targetEpisode,
  } = state;
  const [outerHeight, setOuterHeight] = useState(0);
  const handleLayout = (event: LayoutChangeEvent) => {
    setOuterHeight(event.nativeEvent.layout.height);
  };
  return (
    <View className="mb-8" onLayout={handleLayout}>
      <EpisodesStickyHeader state={state} outerHeight={outerHeight} />
      <SeasonEpisodesSection
        ref={ref}
        movie={movie}
        season={activeSeason ?? seasons[0]}
        episodes={listEpisodes}
        isLoading={listLoading}
        loadingEpisode={loadingEpisode}
        loadingDownloadEpisode={loadingDownloadEpisode}
        onPlayEpisode={(episode) =>
          onPlayEpisode(
            episodeSeasonOf(episode, activeSeason ?? seasons[0]),
            episode.episodeNumber,
          )
        }
        onDownloadEpisode={onDownloadEpisode}
        onOpenSources={onOpenSources}
        searchQuery={searchQuery}
        showSeasonBadge={allSeasonsSearch}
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

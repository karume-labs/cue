import { View } from "react-native";
import { ContinueWatchingProgress } from "@/features/media/components/ContinueWatchingProgress";
import { EpisodesSection } from "@/features/media/components/EpisodesSection";
import { StoredDownloadsCard } from "@/features/media/components/StoredDownloadsCard";
import { SynopsisSection } from "@/features/media/components/SynopsisSection";
import type { useMediaDetailViewState } from "@/features/media/components/use-media-detail-view-state";
import {
  CONTINUE_WATCHING_MAX_PERCENT,
  CONTINUE_WATCHING_MIN_PERCENT,
} from "@/lib/constants";

interface MediaDetailScreenContentPart3Props {
  state: ReturnType<typeof useMediaDetailViewState> & {
    movie: NonNullable<ReturnType<typeof useMediaDetailViewState>["movie"]>;
  };
}

export const MediaDetailScreenContentPart3 = ({
  state,
}: MediaDetailScreenContentPart3Props) => {
  const {
    activeEpisodes,
    activeSeason,
    episodeTarget,
    episodesLoading,
    episodesRef,
    exportingId,
    getScrollY,
    handleDownloadEpisode,
    handleOpenEpisodeSources,
    handleScrubRange,
    loadingDownloadEpisode,
    loadingEpisode,
    movie,
    playEpisodeRef,
    revealEpisode,
    scrollToY,
    seasons,
    setActiveSeason,
    setEpisodeCount,
    completeDownloads,
    handleExportDownload,
    isOffline,
    progress,
  } = state;
  return (
    <View className="px-5 pt-6 pb-16">
      {progress > CONTINUE_WATCHING_MIN_PERCENT &&
        progress < CONTINUE_WATCHING_MAX_PERCENT && (
          <ContinueWatchingProgress progress={progress} />
        )}

      <SynopsisSection movie={movie} />

      {movie.mediaType === "tv" && seasons.length > 0 && (
        <EpisodesSection
          ref={episodesRef}
          movie={movie}
          seasons={seasons}
          activeSeason={activeSeason}
          episodes={activeEpisodes}
          episodesLoading={episodesLoading}
          loadingEpisode={loadingEpisode}
          loadingDownloadEpisode={loadingDownloadEpisode}
          onSelectSeason={setActiveSeason}
          onPlayEpisode={playEpisodeRef}
          onDownloadEpisode={handleDownloadEpisode}
          onOpenSources={handleOpenEpisodeSources}
          targetEpisode={episodeTarget}
          onRevealEpisode={revealEpisode}
          onEpisodeCountChange={setEpisodeCount}
          getScrollY={getScrollY}
          scrollToY={scrollToY}
          onScrubRange={handleScrubRange}
        />
      )}

      {isOffline && (
        <StoredDownloadsCard
          downloads={completeDownloads}
          exportingId={exportingId}
          onExport={handleExportDownload}
        />
      )}
    </View>
  );
};

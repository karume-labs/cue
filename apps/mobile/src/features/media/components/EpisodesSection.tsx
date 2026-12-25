import { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { EpisodesSearchToolbar } from "@/features/media/components/EpisodesSearchToolbar";
import {
  type EpisodeStatusFilter,
  SeasonEpisodesSection,
  type SortKey,
} from "@/features/media/components/SeasonEpisodesSection";
import { SeasonPicker } from "@/features/media/components/SeasonPicker";
import { watchKeyFor } from "@/features/media/services/pickSource/nextEpisode";
import { watchedSeasonsFor } from "@/features/media/utils/watchedSeasons";
import { toast } from "@/features/shared/store/toastStore";
import { useAppStore } from "@/features/shared/store/useAppStore";
import type { Movie, TvEpisode } from "@/types/movie";

interface EpisodesSectionProps {
  movie: Movie;
  seasons: number[];
  activeSeason: number | undefined;
  episodes: TvEpisode[] | undefined;
  episodesLoading: boolean;
  loadingEpisode: number | null;
  loadingDownloadEpisode?: number | null;
  onSelectSeason: (season: number) => void;
  onPlayEpisode: (season: number, episode: number) => void;
  onDownloadEpisode: (episode: TvEpisode) => void;
  onOpenSources: (episode: TvEpisode) => void;
}

// Season chips + the shared episode list for the currently selected season.
export const EpisodesSection = ({
  movie,
  seasons,
  activeSeason,
  episodes,
  episodesLoading,
  loadingEpisode,
  loadingDownloadEpisode,
  onSelectSeason,
  onPlayEpisode,
  onDownloadEpisode,
  onOpenSources,
}: EpisodesSectionProps) => {
  const watchHistory = useAppStore((store) => store.watchHistory);
  const setWatched = useAppStore((store) => store.setWatched);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("episode");
  const [status, setStatus] = useState<EpisodeStatusFilter>("all");
  // The toolbar is a control, not fetched data: show it while episodes load so
  // the page does not jump when the list arrives.
  const showToolbar = episodesLoading || (episodes && episodes.length > 0);
  const episodeList = episodes ?? [];
  const mediaIdForShow = `${movie.mediaType}:${movie.tmdbId}`;
  const watchedSeasons = watchedSeasonsFor({
    mediaId: mediaIdForShow,
    seasons,
    watchHistory,
    episodeRuntimeSeconds: (movie.runtime ?? 0) * 60,
  });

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
      <View className="flex-row items-center justify-between mt-4 mb-1">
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
                  ? `Season ${season} marked unwatched`
                  : `Season ${season} marked watched`,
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
      />
    </View>
  );
};

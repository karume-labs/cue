import { useRef, useState } from "react";
import type { UseMediaDetailActionsOptions } from "@/features/media/hooks/media-detail-actions-types";
import { nextEpisodeToPlay } from "@/features/media/services/pick-source/next-episode";
import { hasAired, shortDateLabel } from "@/features/media/utils/release";
import { useAppStore } from "@/features/shared/store/use-app-store";
import type { TvEpisode } from "@/types/movie";

export const useMediaDetailActionsPart = (
  props: UseMediaDetailActionsOptions,
) => {
  const { movie, mediaId, seasons, activeSeason, activeEpisodes } = props;
  const downloads = useAppStore((store) => store.downloads);
  const watchHistory = useAppStore((store) => store.watchHistory);
  const [isPlayLoading, setIsPlayLoading] = useState(false);
  const [isDownloadLoading, setIsDownloadLoading] = useState(false);
  const [loadingDownloadEpisode, setLoadingDownloadEpisode] = useState<
    number | null
  >(null);
  const downloadEpisodeRef = useRef<number | null>(null);

  // "Watch Now" follows the season the user selected, not the last watched
  // episode from a different season.
  const targetSeason = activeSeason ?? seasons[0];
  const seasonWatchHistory = Object.fromEntries(
    Object.entries(watchHistory).filter(([key]) =>
      targetSeason == null
        ? false
        : key.startsWith(
            `${mediaId}:s${String(targetSeason).padStart(2, "0")}e`,
          ),
    ),
  );
  const nextEpisode =
    movie?.mediaType === "tv" && targetSeason != null
      ? (nextEpisodeToPlay(
          mediaId,
          [
            {
              season: targetSeason,
              count:
                activeEpisodes && activeEpisodes.length > 0
                  ? // Only episodes that are out can be watched, so a show
                    // with an upcoming episode still starts at an aired one.
                    Math.max(
                      activeEpisodes.filter((ep) => hasAired(ep.airDate))
                        .length,
                      1,
                    )
                  : Number.MAX_SAFE_INTEGER,
            },
          ],
          seasonWatchHistory,
          (movie?.runtime ?? 0) * 60,
        ) ?? { season: targetSeason, episode: 1 })
      : undefined;

  // The episode data for the season on screen tells whether a target episode
  // has aired. No data means unknown, and then the old behaviour stays.
  const episodeInfo = (
    season: number,
    episode: number,
  ): TvEpisode | undefined =>
    season === activeSeason
      ? activeEpisodes?.find((item) => item.episodeNumber === episode)
      : undefined;
  const isAired = (season: number, episode: number): boolean => {
    const info = episodeInfo(season, episode);
    return info ? hasAired(info.airDate) : true;
  };

  const nextEpisodeIsOut = nextEpisode
    ? isAired(nextEpisode.season, nextEpisode.episode)
    : true;
  const nextEpisodeAirDate = nextEpisode
    ? episodeInfo(nextEpisode.season, nextEpisode.episode)?.airDate
    : undefined;
  const primaryPlayLabel = nextEpisode
    ? nextEpisodeIsOut
      ? `Watch S${nextEpisode.season}E${nextEpisode.episode}`
      : `Airs ${shortDateLabel(nextEpisodeAirDate)}`
    : undefined;

  // Saved progress for one episode, so a tap on the primary action resumes
  // straight to that point instead of asking a second time in the player.
  const savedTimeFor = (season: number, episode: number): number =>
    watchHistory[
      `${mediaId}:s${String(season).padStart(2, "0")}e${String(
        episode,
      ).padStart(2, "0")}`
    ]?.currentTime ?? 0;
  return {
    downloads,
    isPlayLoading,
    setIsPlayLoading,
    isDownloadLoading,
    setIsDownloadLoading,
    loadingDownloadEpisode,
    setLoadingDownloadEpisode,
    downloadEpisodeRef,
    targetSeason,
    nextEpisode,
    isAired,
    nextEpisodeIsOut,
    primaryPlayLabel,
    savedTimeFor,
  };
};

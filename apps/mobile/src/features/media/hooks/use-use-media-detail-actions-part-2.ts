import type { UseMediaDetailActionsOptions } from "@/features/media/hooks/media-detail-actions-types";
import { useMediaDetailActionsPart } from "@/features/media/hooks/use-use-media-detail-actions-part";
import { findLocalEpisodeDownload } from "@/features/media/services/pick-source/next-episode";
import {
  playEpisode,
  playMovie,
} from "@/features/media/services/pick-source/play-actions";
import {
  openSources,
  pushToPlayer,
} from "@/features/media/services/pick-source/route-builder";
import { isUnreleased } from "@/features/media/utils/release";

export const useMediaDetailActionsPart2 = (
  props: UseMediaDetailActionsOptions,
) => {
  const { movie, seasons, activeSeason, preferredQuality, setLoadingEpisode } =
    props;
  const useMediaDetailActionsPartResult = useMediaDetailActionsPart(props);
  const { downloads, isPlayLoading, setIsPlayLoading } =
    useMediaDetailActionsPartResult;
  const { isDownloadLoading, setIsDownloadLoading, loadingDownloadEpisode } =
    useMediaDetailActionsPartResult;
  const { setLoadingDownloadEpisode, downloadEpisodeRef, targetSeason } =
    useMediaDetailActionsPartResult;
  const { nextEpisode, isAired, nextEpisodeIsOut } =
    useMediaDetailActionsPartResult;
  const { primaryPlayLabel, savedTimeFor } = useMediaDetailActionsPartResult;
  const playEpisodeRef = async (season: number, episode: number) => {
    if (movie?.mediaType !== "tv" || isUnreleased(movie)) return;
    if (!isAired(season, episode)) return;
    const resume = savedTimeFor(season, episode) > 0;
    const local = findLocalEpisodeDownload(movie, season, episode, downloads);
    if (local) {
      pushToPlayer(movie, {
        mode: "local",
        downloadId: local.id,
        season,
        episode,
        resume,
      });
      return;
    }
    await playEpisode(movie, season, episode, {
      preferredQuality,
      resume,
      onLoading: (loading) =>
        setLoadingEpisode(loading ? `${season}:${episode}` : null),
    });
  };

  const handlePrimaryPlay = async () => {
    if (!movie || isUnreleased(movie)) return;
    setIsPlayLoading(true);
    try {
      if (movie.mediaType === "movie") {
        // playMovie is synchronous for movies (it routes to stream or player)
        playMovie(movie, preferredQuality);
        return;
      }
      if (seasons.length === 0) {
        openSources(movie, "stream");
        return;
      }
      const target = nextEpisode ?? {
        season: targetSeason ?? seasons[0],
        episode: 1,
      };
      // The next episode is not out yet: the button waits for its air date.
      if (!isAired(target.season, target.episode)) return;

      const local = findLocalEpisodeDownload(
        movie,
        target.season,
        target.episode,
        downloads,
      );
      if (local) {
        pushToPlayer(movie, {
          mode: "local",
          downloadId: local.id,
          season: target.season,
          episode: target.episode,
          resume: savedTimeFor(target.season, target.episode) > 0,
        });
        return;
      }
      await playEpisode(movie, target.season, target.episode, {
        preferredQuality,
        resume: savedTimeFor(target.season, target.episode) > 0,
        onLoading: (loading) =>
          setLoadingEpisode(
            loading ? `${target.season}:${target.episode}` : null,
          ),
      });
    } finally {
      setIsPlayLoading(false);
    }
  };
  return {
    movie,
    activeSeason,
    preferredQuality,
    isPlayLoading,
    isDownloadLoading,
    setIsDownloadLoading,
    loadingDownloadEpisode,
    setLoadingDownloadEpisode,
    downloadEpisodeRef,
    targetSeason,
    nextEpisode,
    nextEpisodeIsOut,
    primaryPlayLabel,
    playEpisodeRef,
    handlePrimaryPlay,
  };
};

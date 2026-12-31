import {
  episodeKeyOf,
  episodeSeasonOf,
} from "@/features/media/components/season-episode-helpers";
import type { UseMediaDetailActionsOptions } from "@/features/media/hooks/media-detail-actions-types";
import { useMediaDetailActionsPart2 } from "@/features/media/hooks/use-use-media-detail-actions-part-2";
import {
  downloadEpisode,
  downloadMovie,
} from "@/features/media/services/pick-source/download-actions";
import { openSources } from "@/features/media/services/pick-source/route-builder";
import { hasAired, isUnreleased } from "@/features/media/utils/release";
import { toast } from "@/features/shared/store/toast-store";
import type { TvEpisode } from "@/types/movie";

export type { UseMediaDetailActionsOptions } from "@/features/media/hooks/media-detail-actions-types";

// Play / download entry points for the media detail screen: local playback
// when a download exists, an auto-picked best source by default, or the
// source list when the user chose manual source picking.
export const useMediaDetailActions = (props: UseMediaDetailActionsOptions) => {
  const useMediaDetailActionsPart2Result = useMediaDetailActionsPart2(props);
  const { movie, activeSeason, preferredQuality } =
    useMediaDetailActionsPart2Result;
  const { isPlayLoading, isDownloadLoading, setIsDownloadLoading } =
    useMediaDetailActionsPart2Result;
  const {
    loadingDownloadEpisode,
    setLoadingDownloadEpisode,
    downloadEpisodeRef,
  } = useMediaDetailActionsPart2Result;
  const { targetSeason, nextEpisode, nextEpisodeIsOut, primaryPlayLabel } =
    useMediaDetailActionsPart2Result;
  const { playEpisodeRef, handlePrimaryPlay } =
    useMediaDetailActionsPart2Result;
  const downloadTarget =
    movie?.mediaType === "tv"
      ? (nextEpisode ??
        (targetSeason != null
          ? { season: targetSeason, episode: 1 }
          : undefined))
      : undefined;
  const handleDownloadEpisode = async (episode: TvEpisode) => {
    if (movie?.mediaType !== "tv") return;
    if (isUnreleased(movie) || !hasAired(episode.airDate)) return;
    // Show the row spinner at once, while the source is still being resolved.
    if (downloadEpisodeRef.current != null) return;
    const season = episodeSeasonOf(episode, activeSeason);
    const key = episodeKeyOf(episode, activeSeason);
    downloadEpisodeRef.current = key;
    setLoadingDownloadEpisode(key);
    try {
      const result = await downloadEpisode(
        movie,
        season,
        episode.episodeNumber,
        preferredQuality,
      );
      if (result === "started") {
        toast(`Downloading episode ${episode.episodeNumber}.`, "success");
      }
    } catch (error) {
      console.error("Failed to start episode download:", error);
      toast(
        error instanceof Error && error.message
          ? error.message
          : "Could not start this download.",
        "error",
      );
    } finally {
      downloadEpisodeRef.current = null;
      setLoadingDownloadEpisode(null);
    }
  };

  const handleOpenEpisodeSources = (episode: TvEpisode) => {
    if (movie?.mediaType !== "tv") return;
    if (isUnreleased(movie) || !hasAired(episode.airDate)) return;
    openSources(movie, "stream", {
      season: episodeSeasonOf(episode, activeSeason),
      episode: episode.episodeNumber,
    });
  };

  const handleDownloadPress = async () => {
    if (!movie || isUnreleased(movie)) return;
    setIsDownloadLoading(true);
    try {
      if (movie.mediaType === "movie") {
        const result = await downloadMovie(movie, preferredQuality);
        if (result === "started") {
          toast(`Downloading ${movie.title}.`, "success");
        }
        return;
      }
      if (!downloadTarget || !nextEpisodeIsOut) {
        openSources(
          movie,
          "download",
          targetSeason != null ? { season: targetSeason } : undefined,
        );
        return;
      }
      const result = await downloadEpisode(
        movie,
        downloadTarget.season,
        downloadTarget.episode,
        preferredQuality,
      );
      if (result === "started") {
        toast(`Downloading episode ${downloadTarget.episode}.`, "success");
      }
    } catch (error) {
      console.error("Failed to start download:", error);
      toast(
        error instanceof Error && error.message
          ? error.message
          : "Could not start this download.",
        "error",
      );
    } finally {
      setIsDownloadLoading(false);
    }
  };
  return {
    isPlayLoading,
    isDownloadLoading,
    loadingDownloadEpisode,
    primaryPlayLabel,
    primaryPlayDisabled: !nextEpisodeIsOut,
    playEpisodeRef,
    handlePrimaryPlay,
    handleDownloadEpisode,
    handleOpenEpisodeSources,
    handleDownloadPress,
  };
};

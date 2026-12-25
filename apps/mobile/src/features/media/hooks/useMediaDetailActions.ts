import {
  findLocalEpisodeDownload,
  nextEpisodeToPlay,
} from "@/features/media/services/pickSource/nextEpisode";
import {
  downloadEpisode,
  playEpisode,
  playMovie,
} from "@/features/media/services/pickSource/playActions";
import {
  openSources,
  pushToPlayer,
} from "@/features/media/services/pickSource/routeBuilder";
import {
  hasAired,
  isUnreleased,
  shortDateLabel,
} from "@/features/media/utils/release";
import { toast } from "@/features/shared/store/toastStore";
import { useAppStore } from "@/features/shared/store/useAppStore";
import type { Movie, TvEpisode } from "@/types/movie";

interface UseMediaDetailActionsOptions {
  movie: Movie | undefined;
  mediaId: string;
  seasons: number[];
  activeSeason: number | undefined;
  activeEpisodes: TvEpisode[] | undefined;
  preferredQuality: string;
  setLoadingEpisode: (episode: number | null) => void;
}

// Play / download entry points for the media detail screen: one-tap resume
// through the Continue Watching queue, local playback when a download exists,
// or a source picker otherwise.
import { useRef, useState } from "react";

export const useMediaDetailActions = ({
  movie,
  mediaId,
  seasons,
  activeSeason,
  activeEpisodes,
  preferredQuality,
  setLoadingEpisode,
}: UseMediaDetailActionsOptions) => {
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
      onLoading: (loading) => setLoadingEpisode(loading ? episode : null),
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
          setLoadingEpisode(loading ? target.episode : null),
      });
    } finally {
      setIsPlayLoading(false);
    }
  };

  const handleDownloadEpisode = async (episode: TvEpisode) => {
    if (movie?.mediaType !== "tv" || activeSeason == null) return;
    if (isUnreleased(movie) || !hasAired(episode.airDate)) return;
    // Show the row spinner at once, while the source is still being resolved.
    if (downloadEpisodeRef.current != null) return;
    downloadEpisodeRef.current = episode.episodeNumber;
    setLoadingDownloadEpisode(episode.episodeNumber);
    try {
      const started = await downloadEpisode(
        movie,
        activeSeason,
        episode.episodeNumber,
        preferredQuality,
      );
      if (started) {
        toast(`Downloading episode ${episode.episodeNumber}`, "success");
      } else {
        // No source was picked for the user; the sources screen asks them to
        // choose one and confirms the pick there.
        openSources(movie, "download", {
          season: activeSeason,
          episode: episode.episodeNumber,
        });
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
    if (movie?.mediaType !== "tv" || activeSeason == null) return;
    if (isUnreleased(movie) || !hasAired(episode.airDate)) return;
    openSources(movie, "stream", {
      season: activeSeason,
      episode: episode.episodeNumber,
    });
  };

  const handleDownloadPress = async () => {
    if (!movie || isUnreleased(movie)) return;
    setIsDownloadLoading(true);
    try {
      // Routing is synchronous; no artificial wait and no spinner needed.
      openSources(
        movie,
        "download",
        targetSeason != null ? { season: targetSeason } : undefined,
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

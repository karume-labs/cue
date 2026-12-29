import { useEpisodeSeasonScreenStatePart } from "@/features/media/components/use-use-episode-season-screen-state-part";
import {
  findFileForEpisode,
  probeTorrentFiles,
} from "@/features/media/services/pack-files";
import { findLocalEpisodeDownload } from "@/features/media/services/pick-source/next-episode";
import { playEpisode } from "@/features/media/services/pick-source/play-actions";
import { pushToPlayer } from "@/features/media/services/pick-source/route-builder";
import { hasAired } from "@/features/media/utils/release";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { ensureTorrentDaemon } from "@/services/daemon";
import { magnetFromHash } from "@/services/torrents/magnet";
import type { MovieTorrent, TvEpisode } from "@/types/movie";

export const useEpisodeSeasonScreenState = () => {
  const useEpisodeSeasonScreenStatePartResult =
    useEpisodeSeasonScreenStatePart();
  const { season, packHash, packMagnet } =
    useEpisodeSeasonScreenStatePartResult;
  const { movie, episodes, isLoading } = useEpisodeSeasonScreenStatePartResult;
  const { isError, preferredQuality, loadingEpisode } =
    useEpisodeSeasonScreenStatePartResult;
  const { setLoadingEpisode, searchQuery, setSearchQuery } =
    useEpisodeSeasonScreenStatePartResult;
  const { sortBy, setSortBy, status } = useEpisodeSeasonScreenStatePartResult;
  const { setStatus, insets, scrollRef } =
    useEpisodeSeasonScreenStatePartResult;
  const { scrollY, episodesRef, episodeCount } =
    useEpisodeSeasonScreenStatePartResult;
  const { setEpisodeCount, getScrollY, scrollToY } =
    useEpisodeSeasonScreenStatePartResult;
  const handlePlay = async (episode: TvEpisode) => {
    if (!movie) return;
    if (!hasAired(episode.airDate)) return;
    const seasonNum = episode.seasonNumber ?? season;

    const local = findLocalEpisodeDownload(
      movie,
      seasonNum,
      episode.episodeNumber,
      useAppStore.getState().downloads,
    );
    if (local) {
      pushToPlayer(movie, {
        mode: "local",
        downloadId: local.id,
        season: seasonNum,
        episode: episode.episodeNumber,
      });
      return;
    }

    if (packHash) {
      setLoadingEpisode(episode.episodeNumber);
      try {
        await ensureTorrentDaemon();
        const torrent: MovieTorrent = {
          url: "",
          hash: packHash,
          magnet: packMagnet,
          quality: "",
          type: "season",
          seeds: 0,
          peers: 0,
          size: "",
          size_bytes: 0,
          date_uploaded: "",
          date_uploaded_unix: 0,
          kind: "season",
          season,
        };
        const files = await probeTorrentFiles(torrent, movie.title);
        const file = findFileForEpisode(files, season, episode.episodeNumber);
        if (file) {
          const magnet =
            torrent.magnet ?? magnetFromHash(torrent.hash, movie.title);
          pushToPlayer(movie, {
            mode: "stream",
            magnet,
            hash: torrent.hash,
            fileIndex: file.index,
            season,
            episode: episode.episodeNumber,
          });
          return;
        }
      } catch (error) {
        console.error("Failed to stream episode from pack:", error);
      } finally {
        setLoadingEpisode(null);
      }
    }

    await playEpisode(movie, seasonNum, episode.episodeNumber, {
      preferredQuality,
      onLoading: (loading) =>
        setLoadingEpisode(loading ? episode.episodeNumber : null),
    });
  };
  return {
    episodeCount,
    episodes,
    episodesRef,
    getScrollY,
    handlePlay,
    insets,
    isError,
    isLoading,
    loadingEpisode,
    movie,
    scrollRef,
    scrollToY,
    scrollY,
    searchQuery,
    season,
    setEpisodeCount,
    setSearchQuery,
    setSortBy,
    setStatus,
    sortBy,
    status,
  };
};

import { isBadSource } from "@/features/media/services/pick-source/bad-sources";
import {
  episodeTorrentMatches,
  resolveMovieSource,
} from "@/features/media/services/pick-source/episode-source-helpers";
import { resolveEpisodeSource } from "@/features/media/services/pick-source/episode-source-helpers-3";
import { magnetFromHash, normalizeInfoHash } from "@/services/torrents/magnet";
import type { Movie, MovieTorrent } from "@/types/movie";

export interface FailoverSource {
  hash: string;
  magnet: string;
  fileIndex?: number;
}

const isHealthy = (torrent: MovieTorrent, excluded: Set<string>): boolean =>
  (torrent.seeds ?? 0) > 0 &&
  !isBadSource(torrent.hash) &&
  !excluded.has(normalizeInfoHash(torrent.hash));

export const hasNextFailoverSource = (
  movie: Movie,
  season: number | null | undefined,
  episode: number | null | undefined,
  excludeHashes: string[],
): boolean => {
  const excluded = new Set(excludeHashes.map(normalizeInfoHash));
  if (movie.mediaType === "movie") {
    return (movie.torrents ?? []).some(
      (torrent) =>
        (torrent.kind === "movie" || torrent.kind == null) &&
        isHealthy(torrent, excluded),
    );
  }
  if (season == null || episode == null) return false;
  if (
    episodeTorrentMatches(movie, season, episode).some((torrent) =>
      isHealthy(torrent, excluded),
    )
  ) {
    return true;
  }
  return (movie.torrents ?? []).some(
    (torrent) =>
      (torrent.kind === "series" ||
        (torrent.kind === "season" && torrent.season === season)) &&
      isHealthy(torrent, excluded),
  );
};

export const findNextFailoverSource = async (
  movie: Movie,
  season: number | null | undefined,
  episode: number | null | undefined,
  preferredQuality: string | undefined,
  excludeHashes: string[],
): Promise<FailoverSource | undefined> => {
  if (movie.mediaType === "movie") {
    const source = resolveMovieSource(movie, preferredQuality, {
      excludeHashes,
      healthyOnly: true,
    });
    if (!source) return undefined;
    return {
      hash: source.hash,
      magnet: source.magnet ?? magnetFromHash(source.hash, movie.title),
    };
  }
  if (season == null || episode == null) return undefined;
  const resolved = await resolveEpisodeSource(
    movie,
    season,
    episode,
    preferredQuality,
    { excludeHashes, healthyOnly: true },
  );
  if (!resolved) return undefined;
  const { torrent, file } = resolved;
  return {
    hash: torrent.hash,
    magnet: torrent.magnet ?? magnetFromHash(torrent.hash, movie.title),
    fileIndex: file?.index,
  };
};

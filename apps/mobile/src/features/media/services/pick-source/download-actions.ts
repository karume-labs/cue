import { fileBaseName } from "@/features/media/services/pack-files";
import {
  resolveEpisodeSource,
  resolveMovieSource,
} from "@/features/media/services/pick-source/episode-source";
import { openSources } from "@/features/media/services/pick-source/route-builder";
import { shouldAutoPickSource } from "@/features/media/services/pick-source/source-pick-mode";
import { isUnreleased } from "@/features/media/utils/release";
import type { Movie } from "@/types/movie";

// Download entry points share one decision: auto-pick the best healthy source
// for this connection, or open the existing source list for a manual pick.
export type DownloadStartResult = "started" | "picker";

export const downloadMovie = async (
  movie: Movie,
  preferredQuality?: string,
): Promise<DownloadStartResult> => {
  if (isUnreleased(movie)) {
    openSources(movie, "download");
    return "picker";
  }
  if (!shouldAutoPickSource()) {
    openSources(movie, "download");
    return "picker";
  }
  const source = resolveMovieSource(movie, preferredQuality);
  if (!source) {
    openSources(movie, "download");
    return "picker";
  }
  const { DownloadService } = await import(
    "@/services/downloads/download-manager"
  );
  await DownloadService.startTorrentDownload(movie, source);
  return "started";
};

export const downloadEpisode = async (
  movie: Movie,
  season: number,
  episode: number,
  preferredQuality?: string,
): Promise<DownloadStartResult> => {
  if (!shouldAutoPickSource()) {
    openSources(movie, "download", { season, episode });
    return "picker";
  }
  const resolved = await resolveEpisodeSource(
    movie,
    season,
    episode,
    preferredQuality,
  );
  if (!resolved) {
    openSources(movie, "download", { season, episode });
    return "picker";
  }

  const { DownloadService } = await import(
    "@/services/downloads/download-manager"
  );
  if (resolved.file) {
    await DownloadService.startTorrentDownload(movie, resolved.torrent, {
      fileIndex: resolved.file.index,
      fileName: fileBaseName(resolved.file.path),
      fileSize: resolved.file.size,
    });
  } else {
    await DownloadService.startTorrentDownload(movie, resolved.torrent);
  }
  return "started";
};

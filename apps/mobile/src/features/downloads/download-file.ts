import { fileBaseName } from "@/features/media/services/pack-files";
import type { DownloadState } from "@/features/shared/store/types";
import {
  episodeLabel,
  parseEpisodeFromName,
} from "@/services/torrents/structure";

// The name shown for one saved file. A file picked from a season pack uses its
// own name ("S02E03" when the name has one); a whole-torrent download falls
// back to the torrent label.
export const downloadFileLabel = (
  download: DownloadState,
): string | undefined => {
  if (download.torrentFileIndex != null && download.torrentFileName) {
    const parsed = parseEpisodeFromName(download.torrentFileName);
    if (parsed?.episode != null) {
      const season =
        parsed.season != null ? String(parsed.season).padStart(2, "0") : "??";
      return `S${season}E${String(parsed.episode).padStart(2, "0")}`;
    }
    return fileBaseName(download.torrentFileName);
  }
  return episodeLabel(download.movie.torrents?.[0]);
};

// The episode a saved file belongs to, when its own name or its torrent says
// so. A whole season pack has no single episode, so it returns undefined.
export const downloadEpisodeInfo = (
  download: DownloadState,
): { season?: number; episode: number } | undefined => {
  const torrent = download.movie.torrents?.[0];
  const fromFile = download.torrentFileName
    ? parseEpisodeFromName(download.torrentFileName)
    : null;
  const episode = fromFile?.episode ?? torrent?.episode;
  if (episode == null) return undefined;
  const season = fromFile?.season ?? torrent?.season;
  return season != null ? { season, episode } : { episode };
};

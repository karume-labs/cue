import {
  findVideoFiles,
  isVideoPath,
  nameTokens,
} from "@/services/downloads/file-resolver-paths";
import { getDownloadsDirectory } from "@/services/storage-location";
import type { MovieTorrent } from "@/types/movie";
import TorrentDaemon from "~/modules/torrent-daemon";

export const resolveLocalVideoPath = async (
  movie: { torrents?: MovieTorrent[] },
  targetFileName?: string,
): Promise<string | undefined> => {
  const torrent = movie.torrents?.[0];
  if (torrent) {
    try {
      const files = TorrentDaemon.getFiles(torrent.hash)
        .split("\n")
        .map((path) => path.trim())
        .filter(Boolean);
      const videos = files.filter(isVideoPath);
      if (targetFileName) {
        const target = targetFileName.toLowerCase();
        const matched = videos.find((path) => {
          const name = path.toLowerCase();
          return name.includes(target) || target.includes(name);
        });
        if (matched) return `file://${matched}`;
      }
      const video = videos[0];
      if (video) return `file://${video}`;
    } catch {
      // module may not be available (e.g. unsupported platform)
    }
  }

  const tokens = torrent ? nameTokens(torrent) : [];

  try {
    const downloadsDir = getDownloadsDirectory();
    if (!downloadsDir.exists) return undefined;
    const videos = findVideoFiles(downloadsDir);
    if (videos.length === 0) return undefined;

    const matched = videos.filter((file) =>
      tokens.some((token) => file.uri.toLowerCase().includes(token)),
    );
    const pool = matched.length > 0 ? matched : videos;
    if (targetFileName) {
      const target = targetFileName.toLowerCase();
      const named = pool.find((file) => {
        const name = file.name.toLowerCase();
        return name.includes(target) || target.includes(name);
      });
      if (named) return named.uri;
    }
    pool.sort((a, b) => (b.size ?? 0) - (a.size ?? 0));
    return pool[0].uri;
  } catch {
    return undefined;
  }
};

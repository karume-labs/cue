import {
  findFileForEpisode,
  probeTorrentFiles,
} from "@/features/media/services/pack-files";
import { ensureTorrentDaemon } from "@/services/daemon";
import type { Movie, MovieTorrent } from "@/types/movie";

export const PROBE_TIMEOUT_MS = 15_000;

export const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Probe timed out")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });

export const resolveEpisodeFileIndex = async (
  movie: Movie,
  hash: string,
  magnet: string,
  season: number,
  episode: number,
): Promise<number | undefined> => {
  try {
    await ensureTorrentDaemon();
    const torrent: MovieTorrent = {
      url: "",
      hash,
      magnet,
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
    const files = await withTimeout(
      probeTorrentFiles(torrent, movie.title),
      PROBE_TIMEOUT_MS,
    );
    const file = findFileForEpisode(files, season, episode);
    return file?.index;
  } catch (error) {
    console.error("Failed to resolve episode in pack:", error);
    return undefined;
  }
};

import {
  dropPack,
  isTorrentInDaemon,
  isUserTorrentInUse,
  markProbeAdded,
} from "@/features/media/services/pick-source/pack-delivery";
import { ensureTorrentDaemon } from "@/services/daemon";
import { magnetFromHash } from "@/services/torrents/magnet";
import type { MovieTorrent, TorrentFileInfo } from "@/types/movie";
import TorrentDaemon from "~/modules/torrent-daemon";

export interface InspectFiles {
  files: TorrentFileInfo[];
  total: number;
  videos: number;
  totalBytes: number;
}

const INSPECT_TIMEOUT_MS = 15_000;
const inspectCache = new Map<string, Promise<InspectFiles>>();

const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> =>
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

// Reads the real file list for a source without downloading its pieces.
// Results stay cached in memory so opening Inspect again is instant.
export const inspectSourceFiles = (
  torrent: MovieTorrent,
  fallbackTitle: string,
): Promise<InspectFiles> => {
  const key = torrent.hash.toLowerCase();
  const cached = inspectCache.get(key);
  if (cached) return cached;
  const promise = (async () => {
    await ensureTorrentDaemon();
    const ownedByProbe =
      !isUserTorrentInUse(torrent.hash) && !isTorrentInDaemon(torrent.hash);
    if (ownedByProbe) markProbeAdded(torrent.hash);
    try {
      const magnet =
        torrent.magnet ?? magnetFromHash(torrent.hash, fallbackTitle);
      const raw = await withTimeout(
        TorrentDaemon.probeTorrent(magnet),
        INSPECT_TIMEOUT_MS,
      );
      const files = JSON.parse(raw) as TorrentFileInfo[];
      return {
        files,
        total: files.length,
        videos: files.filter((file) => file.video).length,
        totalBytes: files.reduce((sum, file) => sum + file.size, 0),
      };
    } finally {
      if (ownedByProbe) await dropPack(torrent.hash);
    }
  })();
  inspectCache.set(key, promise);
  promise.catch(() => inspectCache.delete(key));
  return promise;
};

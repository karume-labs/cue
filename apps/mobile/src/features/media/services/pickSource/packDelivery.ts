import { magnetFromHash } from "@/services/torrents/magnet";
import type { MovieTorrent } from "@/types/movie";
import TorrentDaemon from "~/modules/torrent-daemon";

// A pack can have many seeds and still deliver zero bytes (for example a dead
// swarm, or peers this network cannot reach). Probing its file list is not
// enough: the file listing comes from metadata. This check asks the daemon to
// fetch the chosen episode file and waits for the first real bytes.
const POLL_MS = 1_000;

export interface DeliverySignal {
  cancelled: boolean;
}

export interface DeliveryResult {
  delivered: boolean;
  /** The full wait passed with zero bytes. */
  timedOut: boolean;
}

export const readFileBytes = (hash: string, fileIndex: number): number => {
  try {
    const raw = TorrentDaemon.getFileTorrentStats(hash, fileIndex);
    if (!raw) return 0;
    const stats = JSON.parse(raw) as { bytes_completed?: number };
    return typeof stats.bytes_completed === "number"
      ? stats.bytes_completed
      : 0;
  } catch {
    return 0;
  }
};

export const waitForPackBytes = async (
  torrent: MovieTorrent,
  fileIndex: number,
  timeoutMs: number,
  fallbackTitle: string,
  signal?: DeliverySignal,
): Promise<DeliveryResult> => {
  if (signal?.cancelled) return { delivered: false, timedOut: false };
  const magnet = torrent.magnet ?? magnetFromHash(torrent.hash, fallbackTitle);
  try {
    // Already-resolved torrents answer at once; a fresh one uses the cached
    // metadata from the probe step.
    await TorrentDaemon.addMagnetFile(magnet, fileIndex);
  } catch {
    return { delivered: false, timedOut: false };
  }

  const startedAt = Date.now();
  for (;;) {
    if (readFileBytes(torrent.hash, fileIndex) > 0) {
      return { delivered: true, timedOut: false };
    }
    if (signal?.cancelled) {
      return { delivered: false, timedOut: false };
    }
    const elapsed = Date.now() - startedAt;
    if (elapsed >= timeoutMs) {
      return { delivered: false, timedOut: true };
    }
    await new Promise((resolve) =>
      setTimeout(resolve, Math.min(POLL_MS, timeoutMs - elapsed)),
    );
  }
};

/** Drops a rejected pack and removes the few probe bytes it wrote. */
export const dropPack = async (hash: string): Promise<void> => {
  try {
    await TorrentDaemon.deleteTorrent(hash);
  } catch {
    // Already gone or never added: nothing to clean up.
  }
};

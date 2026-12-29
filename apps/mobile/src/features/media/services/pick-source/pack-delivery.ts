import { useAppStore } from "@/features/shared/store/use-app-store";
import { StreamService } from "@/services/stream-service";
import { magnetFromHash, normalizeInfoHash } from "@/services/torrents/magnet";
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

// True when the user has a download row for this torrent or a stream that is
// open or starting. Any download row counts, including a paused or finished
// one, so cleanup never removes files the user chose to keep.
export const isUserTorrentInUse = (hash: string): boolean => {
  const key = normalizeInfoHash(hash);
  if (!key) return false;
  const { downloads } = useAppStore.getState();
  for (const download of Object.values(downloads)) {
    for (const torrent of download.movie.torrents ?? []) {
      if (normalizeInfoHash(torrent.hash) === key) return true;
    }
    // Keys are `movie:<tmdbId>:<hash>` or `movie:<tmdbId>:<hash>:<fileIndex>`.
    // Check every segment so a per-file pack download matches too.
    if (download.id.toLowerCase().split(":").includes(key)) return true;
  }
  return StreamService.hasActiveStream(key);
};

export const waitForPackBytes = async (
  torrent: MovieTorrent,
  fileIndex: number,
  timeoutMs: number,
  fallbackTitle: string,
  signal?: DeliverySignal,
): Promise<DeliveryResult> => {
  if (signal?.cancelled) return { delivered: false, timedOut: false };
  // Never call addMagnetFile on a pack the user already downloads or streams:
  // it changes that active torrent's selected pieces. Skip it before the
  // delivery check touches the daemon.
  if (isUserTorrentInUse(torrent.hash)) {
    return { delivered: false, timedOut: false };
  }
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

// Hashes this app run's file probe added to the daemon. A torrent that was
// already in the daemon (for example a user download or stream) is never in
// this set, even when the probe reads its file list.
const probeAddedHashes = new Set<string>();

export const markProbeAdded = (hash: string): void => {
  if (hash) probeAddedHashes.add(normalizeInfoHash(hash));
};

export const wasProbeAdded = (hash: string): boolean =>
  probeAddedHashes.has(normalizeInfoHash(hash));

// True when the daemon already knows this torrent with resolved metadata.
// Unknown torrents and unresolved ones both return "{}", so call this before
// probing and treat a match as an existing torrent we did not add.
export const isTorrentInDaemon = (hash: string): boolean => {
  try {
    const raw = TorrentDaemon.getTorrentStats(hash);
    return Boolean(raw) && raw !== "{}";
  } catch {
    return false;
  }
};

/** Drops a rejected pack only when the probe added it and no user use holds it. */
export const dropPack = async (hash: string): Promise<void> => {
  if (!wasProbeAdded(hash)) return;
  if (isUserTorrentInUse(hash)) return;
  const key = normalizeInfoHash(hash);
  try {
    await TorrentDaemon.deleteTorrent(hash);
    probeAddedHashes.delete(key);
  } catch {
    // Already gone or never added: nothing to clean up.
  }
};

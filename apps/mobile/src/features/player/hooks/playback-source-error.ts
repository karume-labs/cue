import { normalizeInfoHash } from "@/services/torrents/magnet";
import type { Movie } from "@/types/movie";

export const NO_PEER_MESSAGE =
  "No one is sharing this torrent right now (0 seeds), so it cannot start.";

// A manually tapped source with no seeds cannot fetch metadata: fail at once
// instead of waiting out the daemon metadata timeout.
export const hasNoPeersForSource = (
  movie: Movie | undefined,
  hash: string | null | undefined,
): boolean => {
  if (!movie || !hash) return false;
  const key = normalizeInfoHash(hash);
  if (!key) return false;
  const torrent = (movie.torrents ?? []).find(
    (item) => normalizeInfoHash(item.hash) === key,
  );
  return torrent != null && (torrent.seeds ?? 0) <= 0;
};

// A torrent with no peers sits on the metadata wait until it times out. Say
// what happened in plain words and point to another source, instead of
// showing the native daemon error.
export const playbackErrorMessage = (error: unknown): string => {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("timed out waiting for torrent metadata")) {
    return NO_PEER_MESSAGE;
  }
  if (message.includes("torrent metadata unavailable")) {
    return "This torrent has no metadata yet.";
  }
  return message || "Could not start playback. Please try again.";
};

export const isDeadTorrentMessage = (message: string): boolean =>
  message.startsWith("No one is sharing") ||
  message.startsWith("This torrent has no metadata");

import { pushToPlayer } from "@/features/media/services/pick-source/route-builder";
import { magnetFromHash } from "@/services/torrents/magnet";
import type { PlaylistItem } from "@/types/playlist";

// Plays a playlist from `startIndex` onward as a queued watch session: the
// player streams the first episode and auto-advances through the rest.
export const playPlaylistItems = (
  items: PlaylistItem[],
  startIndex = 0,
): void => {
  const first = items[startIndex];
  if (!first) return;

  const queue = items.slice(startIndex).map((item) => ({
    fileIndex: item.episode.fileIndex,
    season: item.episode.season,
    episode: item.episode.episode,
  }));
  const magnet =
    first.torrent.magnet ??
    magnetFromHash(first.torrent.hash, first.movie.title);

  pushToPlayer(first.movie, {
    mode: "stream",
    magnet,
    hash: first.torrent.hash,
    fileIndex: first.episode.fileIndex,
    season: first.episode.season,
    episode: first.episode.episode,
    queue,
  });
};

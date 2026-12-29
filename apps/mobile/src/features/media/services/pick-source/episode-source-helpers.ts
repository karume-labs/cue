import {
  clearBadSource,
  isBadSource,
  markBadSource,
} from "@/features/media/services/pick-source/bad-sources";
import {
  type DeliverySignal,
  dropPack,
  isUserTorrentInUse,
  waitForPackBytes,
} from "@/features/media/services/pick-source/pack-delivery";
import { pickBestTorrent } from "@/features/media/services/pick-source/source-ranking";
import type { Movie, MovieTorrent, TorrentFileInfo } from "@/types/movie";

export const episodeTorrentMatches = (
  movie: Movie,
  season: number,
  episode: number,
): MovieTorrent[] =>
  (movie.torrents ?? []).filter(
    (torrent) =>
      torrent.kind === "episode" &&
      torrent.season === season &&
      torrent.episode != null &&
      (torrent.episode === episode ||
        (torrent.episodeEnd != null &&
          episode >= torrent.episode &&
          episode <= torrent.episodeEnd)),
  );

export const DELIVERY_TIMEOUT_MS = 180_000;

export const healthyPacks = new Set<string>();

export interface ResolvedSource {
  torrent: MovieTorrent;
  file?: TorrentFileInfo;
}

export interface SourceResolveOptions {
  excludeHashes?: string[];
  healthyOnly?: boolean;
}

export const resolveMovieSource = (
  movie: Movie,
  preferredQuality?: string,
  options?: SourceResolveOptions,
): MovieTorrent | undefined => {
  const excluded = new Set(
    (options?.excludeHashes ?? []).map((hash) => hash.trim().toLowerCase()),
  );
  const candidates = (movie.torrents ?? []).filter(
    (torrent) =>
      (torrent.kind === "movie" || torrent.kind == null) &&
      !isBadSource(torrent.hash) &&
      !excluded.has(torrent.hash.trim().toLowerCase()),
  );
  // A source with no seeds cannot deliver bytes, so it loses to any healthy
  // source. If every source is dead, keep them as the last resort.
  const healthy = candidates.filter((torrent) => (torrent.seeds ?? 0) > 0);
  const pool =
    healthy.length > 0 || options?.healthyOnly ? healthy : candidates;
  return pickBestTorrent(
    pool,
    preferredQuality,
    movie.runtime > 0 ? movie.runtime * 60 : undefined,
  );
};

export const pickDeliverablePack = async (
  entries: ResolvedSource[],
  timeoutMs: number,
  fallbackTitle: string,
): Promise<ResolvedSource | undefined> => {
  // Skip any pack the user already downloads or streams before the delivery
  // check: addMagnetFile changes its selected pieces. A skipped pack is not
  // marked bad and is not dropped.
  const checkable = entries.filter(
    (entry) => !isUserTorrentInUse(entry.torrent.hash),
  );
  if (checkable.length === 0) return undefined;

  const signals: DeliverySignal[] = checkable.map(() => ({ cancelled: false }));
  const timedOut: ResolvedSource[] = [];

  return new Promise<ResolvedSource | undefined>((resolve) => {
    let settled = false;
    let remaining = checkable.length;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const finish = (winner: ResolvedSource | undefined) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      for (const signal of signals) signal.cancelled = true;
      for (const entry of checkable) {
        if (entry === winner) continue;
        // Only a pack that waited its full check time and showed zero bytes is
        // bad. A slower pack that was still trying when another won keeps its
        // place for the next try.
        if (timedOut.includes(entry)) {
          markBadSource(entry.torrent.hash);
        }
        void dropPack(entry.torrent.hash);
      }
      if (winner) {
        clearBadSource(winner.torrent.hash);
        healthyPacks.add(winner.torrent.hash.toLowerCase());
      }
      resolve(winner);
    };

    timer = setTimeout(() => finish(undefined), timeoutMs);

    for (const [index, entry] of checkable.entries()) {
      const fileIndex = entry.file?.index;
      if (fileIndex == null) {
        remaining -= 1;
        if (remaining === 0) finish(undefined);
        continue;
      }
      void waitForPackBytes(
        entry.torrent,
        fileIndex,
        timeoutMs,
        fallbackTitle,
        signals[index],
      )
        .then((result) => {
          if (settled) return;
          if (result.delivered) {
            finish(entry);
            return;
          }
          if (result.timedOut) timedOut.push(entry);
          remaining -= 1;
          if (remaining === 0) finish(undefined);
        })
        .catch(() => {
          if (settled) return;
          remaining -= 1;
          if (remaining === 0) finish(undefined);
        });
    }
  });
};

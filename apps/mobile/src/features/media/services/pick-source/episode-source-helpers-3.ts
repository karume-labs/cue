import {
  findFileForEpisode,
  probeTorrentFiles,
} from "@/features/media/services/pack-files";
import { isBadSource } from "@/features/media/services/pick-source/bad-sources";
import {
  DELIVERY_TIMEOUT_MS,
  episodeTorrentMatches,
  healthyPacks,
  pickDeliverablePack,
  type ResolvedSource,
  type SourceResolveOptions,
} from "@/features/media/services/pick-source/episode-source-helpers";
import {
  PROBE_TIMEOUT_MS,
  withTimeout,
} from "@/features/media/services/pick-source/episode-source-helpers-2";
import {
  isTorrentInDaemon,
  isUserTorrentInUse,
  markProbeAdded,
} from "@/features/media/services/pick-source/pack-delivery";
import {
  pickBestTorrent,
  scoreTorrent,
} from "@/features/media/services/pick-source/source-ranking";
import { ensureTorrentDaemon } from "@/services/daemon";
import type { Movie, MovieTorrent, TorrentFileInfo } from "@/types/movie";

export const TOTAL_RESOLVE_BUDGET_MS = 210_000;

export const MAX_PACK_CANDIDATES = 5;

export const packFileCache = new Map<string, Promise<TorrentFileInfo[]>>();

export const probePack = (
  torrent: MovieTorrent,
  fallbackTitle: string,
): Promise<TorrentFileInfo[]> => {
  const cached = packFileCache.get(torrent.hash);
  if (cached) return cached;
  // Mark this hash as probe-added only when it was not already in the daemon
  // and the user has no download or stream for it. Cleanup uses this to avoid
  // deleting torrents that the probe did not create.
  const ownedByProbe =
    !isUserTorrentInUse(torrent.hash) && !isTorrentInDaemon(torrent.hash);
  const promise = withTimeout(
    probeTorrentFiles(torrent, fallbackTitle),
    PROBE_TIMEOUT_MS,
  ).then((files) => {
    if (ownedByProbe) markProbeAdded(torrent.hash);
    return files;
  });
  packFileCache.set(torrent.hash, promise);
  promise.catch(() => packFileCache.delete(torrent.hash));
  return promise;
};

export const resolveEpisodeSource = async (
  movie: Movie,
  season: number,
  episode: number,
  preferredQuality?: string,
  options?: SourceResolveOptions,
): Promise<ResolvedSource | undefined> => {
  const startedAt = Date.now();
  const durationSeconds = movie.runtime > 0 ? movie.runtime * 60 : undefined;
  const excluded = new Set(
    (options?.excludeHashes ?? []).map((hash) => hash.trim().toLowerCase()),
  );
  const allowed = (torrent: MovieTorrent) =>
    !isBadSource(torrent.hash) &&
    !excluded.has(torrent.hash.trim().toLowerCase());
  const bestExact = pickBestTorrent(
    episodeTorrentMatches(movie, season, episode).filter(allowed),
    preferredQuality,
    durationSeconds,
  );
  // A dead exact release (0 seeds) is skipped: the probe would sit on it and
  // the stream would never deliver a byte. Let the sources screen offer it.
  if (bestExact && (bestExact.seeds ?? 0) > 0) {
    return { torrent: bestExact };
  }

  const packs = (movie.torrents ?? [])
    .filter(
      (torrent) =>
        (torrent.kind === "season" && torrent.season === season
          ? true
          : torrent.kind === "series") && allowed(torrent),
    )
    .sort(
      (a, b) =>
        scoreTorrent(b, preferredQuality, durationSeconds) -
        scoreTorrent(a, preferredQuality, durationSeconds),
    );
  // Healthy packs first. Only when no pack has seeds do we try the rest.
  const healthy = packs.filter((pack) => (pack.seeds ?? 0) > 0);
  const pool = healthy.length > 0 || options?.healthyOnly ? healthy : packs;
  const candidates = pool.slice(0, MAX_PACK_CANDIDATES);
  if (candidates.length === 0) return undefined;

  try {
    await ensureTorrentDaemon();
  } catch {
    return undefined;
  }

  // Probe every candidate at once, so a slow pack never hides a playable one.
  const probed = await Promise.all(
    candidates.map(async (pack): Promise<ResolvedSource | null> => {
      // Season packs know their season; series packs match on episode only.
      if (pack.kind === "season" && pack.season !== season) return null;
      const matchSeason =
        pack.kind === "season" && pack.season === season ? season : undefined;
      try {
        const files = await probePack(pack, movie.title);
        const file = findFileForEpisode(files, matchSeason, episode);
        return file ? { torrent: pack, file } : null;
      } catch {
        // Unprobeable pack (no peers yet) - let another candidate try.
        return null;
      }
    }),
  );
  const entries = probed.filter(
    (entry): entry is ResolvedSource => entry !== null,
  );
  if (entries.length === 0) return undefined;

  // Use a pack that already delivered bytes in this app run first.
  const known = entries.find((entry) =>
    healthyPacks.has(entry.torrent.hash.toLowerCase()),
  );
  if (known) return known;

  const elapsed = Date.now() - startedAt;
  const remaining = Math.max(5_000, TOTAL_RESOLVE_BUDGET_MS - elapsed);
  const deliveryMs = Math.min(DELIVERY_TIMEOUT_MS, remaining);
  return pickDeliverablePack(entries, deliveryMs, movie.title);
};

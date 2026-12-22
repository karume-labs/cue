import {
  findFileForEpisode,
  probeTorrentFiles,
} from "@/features/media/services/packFiles";
import {
  clearBadSource,
  isBadSource,
  markBadSource,
} from "@/features/media/services/pickSource/badSources";
import {
  type DeliverySignal,
  dropPack,
  isTorrentInDaemon,
  isUserTorrentInUse,
  markProbeAdded,
  waitForPackBytes,
} from "@/features/media/services/pickSource/packDelivery";
import {
  pickBestTorrent,
  scoreTorrent,
} from "@/features/media/services/pickSource/sourceRanking";
import { ensureTorrentDaemon } from "@/services/daemon";
import type { Movie, MovieTorrent, TorrentFileInfo } from "@/types/movie";

// Torrents covering a single episode: an exact SxxExx release or a range like
// S01E01-E10 that spans it.
const episodeTorrentMatches = (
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

// Probing a pack hits the swarm and can be slow; cache the file listing per
// torrent so switching between episodes of the same pack is instant. A pack
// that does not answer within the timeout is dropped from the cache, so a
// later try can still reach it.
const PROBE_TIMEOUT_MS = 15_000;
// A whole episode lookup stops after this long, then the sources screen opens
// instead of a spinner that never ends.
const TOTAL_RESOLVE_BUDGET_MS = 210_000;
// How long a candidate pack may take to deliver its first bytes. A slow but
// healthy pack (Smallville 720p took about two minutes on a slow link) needs
// the full window before it is called dead.
const DELIVERY_TIMEOUT_MS = 180_000;
// Only test the top few packs; probing every season and series pack at once
// would add many swarms to the daemon.
const MAX_PACK_CANDIDATES = 5;

const packFileCache = new Map<string, Promise<TorrentFileInfo[]>>();
// Packs that already delivered bytes in this app run. The next episode of the
// same pack can stream without another delivery test.
const healthyPacks = new Set<string>();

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

const probePack = (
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

export interface ResolvedSource {
  torrent: MovieTorrent;
  file?: TorrentFileInfo;
}

export const resolveMovieSource = (
  movie: Movie,
  preferredQuality?: string,
): MovieTorrent | undefined =>
  pickBestTorrent(
    (movie.torrents ?? []).filter(
      (torrent) => torrent.kind === "movie" || torrent.kind == null,
    ),
    preferredQuality,
    movie.runtime > 0 ? movie.runtime * 60 : undefined,
  );

// Pick the first candidate whose episode file really delivers bytes. Each
// candidate is asked for its file in parallel: the first one to show bytes
// wins, and the rest are dropped. A pack is marked bad only after its whole
// delivery check ends with zero bytes.
const pickDeliverablePack = async (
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

// Best playable source for one episode: an exact episode torrent with seeds
// wins, then a healthy season/series pack whose episode file delivers bytes.
// Returns undefined when nothing resolves (the caller opens the sources
// screen).
export const resolveEpisodeSource = async (
  movie: Movie,
  season: number,
  episode: number,
  preferredQuality?: string,
): Promise<ResolvedSource | undefined> => {
  const startedAt = Date.now();
  const durationSeconds = movie.runtime > 0 ? movie.runtime * 60 : undefined;
  const bestExact = pickBestTorrent(
    episodeTorrentMatches(movie, season, episode).filter(
      (torrent) => !isBadSource(torrent.hash),
    ),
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
          : torrent.kind === "series") && !isBadSource(torrent.hash),
    )
    .sort(
      (a, b) =>
        scoreTorrent(b, preferredQuality, durationSeconds) -
        scoreTorrent(a, preferredQuality, durationSeconds),
    );
  // Healthy packs first. Only when no pack has seeds do we try the rest.
  const healthy = packs.filter((pack) => (pack.seeds ?? 0) > 0);
  const candidates = (healthy.length > 0 ? healthy : packs).slice(
    0,
    MAX_PACK_CANDIDATES,
  );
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

// Resolves the file index inside a season/series pack that serves a given
// episode, so the player can switch episodes in place without a new route.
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

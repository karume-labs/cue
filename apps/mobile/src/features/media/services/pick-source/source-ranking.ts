import { maxComfortableBytes } from "@/services/network/throughput";
import type { MovieTorrent } from "@/types/movie";

// Preferred quality first, then resolution, then seeders.
const QUALITY_RANK: Record<string, number> = {
  "2160P": 0,
  "4K": 0,
  "1080P": 1,
  "720P": 2,
  "480P": 3,
};

export const qualityRank = (quality: string): number =>
  QUALITY_RANK[quality.toUpperCase()] ?? Object.keys(QUALITY_RANK).length;

// A source that cannot stream on the measured connection loses to one that
// fits, even when it has the preferred quality (E1).
const FITS_BONUS = 50_000;
// A torrent with no seeds cannot start: it must never beat a healthy source,
// even one in the preferred quality. (Smallville S01E03 has no seeds on its
// only exact episode release, while the season pack has 56.)
const DEAD_SOURCE_PENALTY = 1_000_000;
// Preferred quality should win between two healthy sources, but not over a
// much better seeded one: a 720p pack with 5 seeds took 1.5 minutes with no
// byte, while the 1080p season pack with 56 seeds streams. Preferred quality
// gives 5 000 points, each seed gives 100 points (up to 100 seeds).
const PREFERRED_QUALITY_BONUS = 5_000;
const SEED_POINTS = 100;
const MAX_SEED_POINTS_COUNTED = 100;

// Small tie-breakers from provider metadata. They stay below one quality
// step, so a trusted or well-commented source wins between similar swarms
// without beating a much better seeded one.
const sourceMetadataBonus = (torrent: MovieTorrent): number => {
  const trusted = torrent.trusted ? 400 : 0;
  const comments = Math.min(10, torrent.comments ?? 0) * 20;
  const downloads = torrent.downloads
    ? Math.min(200, Math.round(Math.log10(torrent.downloads + 1) * 60))
    : 0;
  return trusted + comments + downloads;
};

export const scoreTorrent = (
  torrent: MovieTorrent,
  preferredQuality?: string,
  durationSeconds?: number,
): number => {
  const preferred = (preferredQuality ?? "720p").toUpperCase();
  const preferredBonus =
    torrent.quality.toUpperCase() === preferred ? PREFERRED_QUALITY_BONUS : 0;
  // A season/series pack streams one episode file, not the whole pack, so its
  // total size must not make it lose to a smaller pack with dead peers.
  const isPack = torrent.kind === "season" || torrent.kind === "series";
  const cap = maxComfortableBytes(durationSeconds ?? 0);
  const fitsBonus = !isPack && torrent.size_bytes <= cap ? FITS_BONUS : 0;
  const seeds = torrent.seeds ?? 0;
  const health =
    seeds <= 0
      ? -DEAD_SOURCE_PENALTY
      : Math.min(seeds, MAX_SEED_POINTS_COUNTED) * SEED_POINTS +
        sourceMetadataBonus(torrent);
  return (
    fitsBonus +
    preferredBonus +
    (Object.keys(QUALITY_RANK).length - qualityRank(torrent.quality)) * 1000 +
    health
  );
};

export const pickBestTorrent = (
  torrents: MovieTorrent[] | undefined,
  preferredQuality?: string,
  durationSeconds?: number,
): MovieTorrent | undefined => {
  if (!torrents || torrents.length === 0) return undefined;
  return [...torrents].sort(
    (a, b) =>
      scoreTorrent(b, preferredQuality, durationSeconds) -
      scoreTorrent(a, preferredQuality, durationSeconds),
  )[0];
};

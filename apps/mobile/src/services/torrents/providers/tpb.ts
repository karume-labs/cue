import { THEPIRATEBAY_API_BASE_URL } from "@/lib/constants";
import { formatSize } from "@/lib/format";
import { fetchWithTimeout } from "@/services/torrents/http";
import { magnetFromHash, normalizeInfoHash } from "@/services/torrents/magnet";
import { parseQuality, parseSizeBytes } from "@/services/torrents/parsing";
import type { Movie, MovieTorrent } from "@/types/movie";

interface TpbResult {
  id: string;
  name: string;
  info_hash: string;
  seeders: string;
  leechers: string;
  size: string;
  category: string;
  num_files?: string;
  username?: string;
  status?: string;
  added?: string;
}

// TPB splits TV in two categories: 205 (TV shows, mostly SD) and 208 (TV
// shows HD). Carrossel (SBT, 2012) is only in 205, so a 208-only search came
// back empty. Ask for both and keep whichever answers.
const TV_CATEGORIES = [205, 208];

const isPlaceholder = (torrent: TpbResult): boolean =>
  torrent.id === "0" || /^0*$/.test(normalizeInfoHash(torrent.info_hash ?? ""));

// TV / anime / fallback: The Pirate Bay (apibay)
const queryTpb = async (
  movie: Movie,
  category?: number,
  season?: number,
): Promise<MovieTorrent[]> => {
  // Appending the year helps movies (YTS-style releases); TV/anime torrents
  // are titled by season/episode, so keep those searches lean. An explicit
  // season narrows the query to that season's packs/episodes.
  const yearSuffix =
    movie.mediaType === "movie" && movie.year > 0 ? ` ${movie.year}` : "";
  const seasonSuffix = season != null ? ` S${pad2(season)}` : "";
  let url = `${THEPIRATEBAY_API_BASE_URL}/q.php?q=${encodeURIComponent(
    `${movie.title}${seasonSuffix}${yearSuffix}`,
  )}`;
  if (category) url += `&cat=${category}`;

  const response = await fetchWithTimeout(url);
  if (!response.ok) {
    return [];
  }

  const results = (await response.json()) as TpbResult[] | string;
  if (!Array.isArray(results)) {
    return [];
  }

  // A movie query also returns other films that carry the same word
  // ("Home" also finds "Daddy's Home", "Home Sweet Hell"). A release name
  // starts with the film title, so keep those and drop the rest.
  const matched =
    movie.mediaType === "movie" ? sameMovie(results, movie) : results;

  // An empty apibay answer is one row named "No results returned" with a
  // zero hash. It is not a torrent, so never show it as a source.
  return matched
    .filter((torrent) => !isPlaceholder(torrent))
    .slice(0, 25)
    .map((torrent) => {
      const hash = normalizeInfoHash(torrent.info_hash);
      const magnet = magnetFromHash(hash, torrent.name);
      return {
        url: magnet,
        magnet,
        hash,
        quality: parseQuality(torrent.name),
        type: "video",
        seeds: Number(torrent.seeders) || 0,
        peers: Number(torrent.leechers) || 0,
        size: formatSize(parseSizeBytes(torrent.size)),
        size_bytes: parseSizeBytes(torrent.size),
        date_uploaded: "",
        date_uploaded_unix: Number(torrent.added) || 0,
        source: "tpb" as const,
        sourceId: torrent.id,
        uploader:
          torrent.username && torrent.username !== "No_Username"
            ? torrent.username
            : undefined,
        fileCount: Number(torrent.num_files) || undefined,
        trusted: torrent.status === "trusted" || torrent.status === "vip",
      };
    });
};

const fetchTpbTorrents = (
  movie: Movie,
  category?: number,
  season?: number,
): Promise<MovieTorrent[]> => queryTpb(movie, category, season);

// One slow or dead TV category must not throw away the other category's
// results, so each query is guarded on its own.
const fetchTpbTvTorrents = async (
  movie: Movie,
  season?: number,
): Promise<MovieTorrent[]> => {
  const lists = await Promise.all(
    TV_CATEGORIES.map((category) =>
      queryTpb(movie, category, season).catch(() => [] as MovieTorrent[]),
    ),
  );
  return lists.flat();
};

const pad2 = (n: number): string => String(n).padStart(2, "0");

const normalize = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// Keeps the releases that name this film first. Nothing is dropped when no
// release matches: an empty list would hide the sources the user can still try.
const sameMovie = (results: TpbResult[], movie: Movie): TpbResult[] => {
  const title = normalize(movie.title);
  if (!title) return results;
  const kept = results.filter((result) => {
    const name = normalize(result.name);
    if (!name.startsWith(title)) return false;
    return movie.year <= 0 || name.includes(String(movie.year));
  });
  return kept.length > 0 ? kept : results;
};

export { fetchTpbTorrents, fetchTpbTvTorrents };

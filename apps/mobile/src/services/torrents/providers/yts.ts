import { YTS_API_BASE_URL } from "@/lib/constants";
import { fetchWithTimeout } from "@/services/torrents/http";
import { normalizeInfoHash } from "@/services/torrents/magnet";
import type { Movie, MovieTorrent } from "@/types/movie";

interface YtsMovie {
  title: string;
  year?: number;
  torrents?: MovieTorrent[];
}

// YTS searches the whole title, so a query for "Home" also returns "Chasing
// Home", "Welcome Home" and so on. Taking the first result played a different
// film: the wrong torrent, and no peers for the film the user opened. Only a
// record with the same name counts, and then the same year wins.
const normalizeTitle = (title: string): string =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const pickMovie = (results: YtsMovie[], movie: Movie): YtsMovie | undefined => {
  const wanted = normalizeTitle(movie.title);
  const sameTitle = results.filter((r) => normalizeTitle(r.title) === wanted);
  if (sameTitle.length === 0) return undefined;
  if (movie.year <= 0) return sameTitle[0];
  // Same name and same year only (one year off covers release-year shifts).
  // Taking another year's film played the wrong movie: "Rio" (2011) streamed
  // the 1939 film because that record was the only one on the first page.
  const exactYear = sameTitle.find((r) => r.year === movie.year);
  if (exactYear) return exactYear;
  return sameTitle.find(
    (r) => r.year != null && Math.abs(r.year - movie.year) <= 1,
  );
};

// Movies: YTS
const fetchYtsTorrents = async (movie: Movie): Promise<MovieTorrent[]> => {
  // limit=50: the default page of 20 can miss the right record for a short
  // title like "Rio" and return an older film with the same name instead.
  const url = `${YTS_API_BASE_URL}/list_movies.json?query_term=${encodeURIComponent(
    movie.title,
  )}&limit=50`;
  const response = await fetchWithTimeout(url);
  if (!response.ok) return [];

  const data = await response.json();
  const results: YtsMovie[] = data?.data?.movies ?? [];
  const exact = pickMovie(results, movie);
  // No record with this name: the caller then uses The Pirate Bay instead of
  // streaming a different film's torrent.
  if (!exact) return [];

  return (exact.torrents ?? []).map((torrent) => ({
    url: torrent.url,
    hash: normalizeInfoHash(torrent.hash),
    quality: torrent.quality,
    type: torrent.type,
    seeds: torrent.seeds,
    peers: torrent.peers,
    size: torrent.size,
    size_bytes: torrent.size_bytes,
    date_uploaded: torrent.date_uploaded,
    date_uploaded_unix: torrent.date_uploaded_unix,
    source: "yts" as const,
  }));
};

export { fetchYtsTorrents };

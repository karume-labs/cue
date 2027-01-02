import { NYAA_RSS_BASE_URL } from "@/lib/constants";
import { fetchWithTimeout } from "@/services/torrents/http";
import { magnetFromHash, normalizeInfoHash } from "@/services/torrents/magnet";
import { parseQuality } from "@/services/torrents/parsing";
import type { Movie, MovieTorrent } from "@/types/movie";

// Anime: Nyaa RSS
interface NyaaItem {
  title: string;
  infoHash: string;
  seeders: number;
  leechers: number;
  size: string;
  comments: number;
  downloads: number;
  trusted: boolean;
  sourceId: string;
  uploadedAt: number;
}

const ALL_ZERO_HASH = /^0+$/;

const parseNyaaRss = (xml: string): NyaaItem[] => {
  const items: NyaaItem[] = [];
  const text = (block: string, tag: string): string => {
    const match = block.match(new RegExp(`<${tag}>([^<]*)</${tag}>`));
    return match ? match[1] : "";
  };

  const blocks = xml.match(/<item>([\s\S]*?)<\/item>/g) ?? [];
  for (const block of blocks) {
    const title = text(block, "title");
    const infoHash = normalizeInfoHash(text(block, "nyaa:infoHash"));
    const seeders = Number(text(block, "nyaa:seeders")) || 0;
    const leechers = Number(text(block, "nyaa:leechers")) || 0;
    const size = text(block, "nyaa:size");
    const comments = Number(text(block, "nyaa:comments")) || 0;
    const downloads = Number(text(block, "nyaa:downloads")) || 0;
    const trusted = text(block, "nyaa:trusted") === "Yes";
    const guid = block.match(/<guid[^>]*>([^<]*)<\/guid>/)?.[1] ?? "";
    const sourceId = guid.match(/\/view\/(\d+)/)?.[1] ?? "";
    const uploadedAt = Date.parse(text(block, "pubDate")) / 1000 || 0;
    if (
      title &&
      infoHash &&
      title !== "No results returned" &&
      !ALL_ZERO_HASH.test(infoHash)
    ) {
      items.push({
        title,
        infoHash,
        seeders,
        leechers,
        size,
        comments,
        downloads,
        trusted,
        sourceId,
        uploadedAt,
      });
    }
  }
  return items;
};

const fetchNyaaTorrents = async (movie: Movie): Promise<MovieTorrent[]> => {
  const url = `${NYAA_RSS_BASE_URL}/?page=rss&q=${encodeURIComponent(
    movie.title,
  )}&c=1_2&f=0`;

  const response = await fetchWithTimeout(url);
  if (!response.ok) return [];

  const xml = await response.text();
  return parseNyaaRss(xml)
    .slice(0, 10)
    .map((item) => ({
      url: magnetFromHash(item.infoHash, item.title),
      magnet: magnetFromHash(item.infoHash, item.title),
      hash: item.infoHash,
      quality: parseQuality(item.title),
      type: "episode",
      seeds: item.seeders,
      peers: item.leechers,
      size: item.size,
      size_bytes: 0,
      date_uploaded: "",
      date_uploaded_unix: item.uploadedAt,
      source: "nyaa" as const,
      sourceId: item.sourceId || undefined,
      downloads: item.downloads,
      comments: item.comments,
      trusted: item.trusted,
    }));
};

export { fetchNyaaTorrents };

import { NYAA_RSS_BASE_URL, THEPIRATEBAY_API_BASE_URL } from "@/lib/constants";
import { fetchWithTimeout } from "@/services/torrents/http";
import type { MovieTorrent } from "@/types/movie";

export interface SourceComment {
  author?: string;
  text: string;
}

export interface SourceDetails {
  notes?: string;
  comments: SourceComment[];
  commentCount?: number;
  fileCount?: number;
  uploader?: string;
  trusted?: boolean;
  downloads?: number;
  addedAt?: number;
}

const decodeEntities = (value: string): string =>
  value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

export const initialSourceDetails = (torrent: MovieTorrent): SourceDetails => ({
  comments: [],
  commentCount: torrent.comments,
  fileCount: torrent.fileCount,
  uploader: torrent.uploader,
  trusted: torrent.trusted,
  downloads: torrent.downloads,
  addedAt: torrent.date_uploaded_unix || undefined,
});

interface TpbDetails {
  descr?: string;
  num_files?: string | number;
  username?: string;
  status?: string;
  added?: string | number;
}

const fetchTpbDetails = async (
  base: SourceDetails,
  sourceId: string,
): Promise<SourceDetails> => {
  const response = await fetchWithTimeout(
    `${THEPIRATEBAY_API_BASE_URL}/t.php?id=${encodeURIComponent(sourceId)}`,
    undefined,
    8_000,
  );
  if (!response.ok) return base;
  const data = (await response.json()) as TpbDetails;
  const notes = data.descr ? decodeEntities(data.descr) : undefined;
  return {
    ...base,
    notes: notes || undefined,
    fileCount: Number(data.num_files) || base.fileCount,
    uploader:
      data.username && data.username !== "No_Username"
        ? data.username
        : base.uploader,
    trusted:
      data.status === "trusted" || data.status === "vip" ? true : base.trusted,
    addedAt: Number(data.added) || base.addedAt,
  };
};

const parseNyaaComments = (
  html: string,
): { comments: SourceComment[]; count: number } => {
  const countMatch = html.match(/Comments\s*-\s*(\d+)/i);
  const count = countMatch ? Number(countMatch[1]) : 0;
  const chunks = html
    .split('class="panel panel-default comment-panel"')
    .slice(1, 6);
  const comments: SourceComment[] = [];
  for (const chunk of chunks) {
    const author = chunk.match(
      /<a class="text-default"[^>]*>([^<]+)<\/a>/,
    )?.[1];
    const body = chunk.match(
      /class="comment-content"[^>]*>([\s\S]*?)<\/div>/,
    )?.[1];
    const text = body
      ? decodeEntities(
          body
            .replace(/!\[[^\]]*\]\([^)]*\)/g, "[image]")
            .replace(/<img[^>]*>/gi, "[image]")
            .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1"),
        )
      : "";
    if (text) {
      comments.push({
        author: author ? decodeEntities(author) : undefined,
        text,
      });
    }
  }
  return { comments, count: Math.max(count, comments.length) };
};

const fetchNyaaDetails = async (
  base: SourceDetails,
  sourceId: string,
): Promise<SourceDetails> => {
  const response = await fetchWithTimeout(
    `${NYAA_RSS_BASE_URL}/view/${encodeURIComponent(sourceId)}`,
    undefined,
    8_000,
  );
  if (!response.ok) return base;
  const html = await response.text();
  const { comments, count } = parseNyaaComments(html);
  return { ...base, comments, commentCount: count };
};

// Reads the source page metadata only when the provider has it. A failure
// keeps the listing metadata, so Inspect always opens with useful facts.
export const fetchSourceDetails = async (
  torrent: MovieTorrent,
): Promise<SourceDetails> => {
  const base = initialSourceDetails(torrent);
  try {
    if (torrent.source === "tpb" && torrent.sourceId) {
      return await fetchTpbDetails(base, torrent.sourceId);
    }
    if (torrent.source === "nyaa" && torrent.sourceId) {
      return await fetchNyaaDetails(base, torrent.sourceId);
    }
  } catch {
    // Keep the listing metadata when the extra request fails.
  }
  return base;
};

import { type ClipTokenPayload, decodeClipToken } from "@/lib/share-clip-token";
import { magnetFromHash } from "@/services/torrents/magnet";

export interface SharedClipPayload {
  v: 1;
  title: string;
  note?: string;
  start: number;
  end: number;
  /** Always "video" on a link: a photo clip plays as a short moment. */
  kind?: "video" | "photo";
  mode?: string;
  magnet?: string;
  hash?: string;
  downloadId?: string;
  fileIndex?: number;
  mediaType?: "movie" | "tv";
  tmdbId?: number;
  season?: number;
  episode?: number;
}

export const safeDecodeURIComponent = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

export const sharedPayloadFromToken = (
  token: ClipTokenPayload,
): SharedClipPayload => {
  const start = Math.max(0, token.start);
  const end = Math.max(start + 1, token.end);
  const payload: SharedClipPayload = {
    v: 1,
    title: token.title || "Shared clip",
    note: token.note?.trim() || undefined,
    start,
    end,
    kind: "video",
    mode: token.mode,
    hash: token.hash,
    downloadId: token.downloadId,
    fileIndex: token.fileIndex,
    mediaType: token.mediaType,
    tmdbId: token.tmdbId,
    season: token.season,
    episode: token.episode,
  };
  if (token.mode === "stream" && token.hash) {
    payload.magnet = magnetFromHash(token.hash, payload.title);
  }
  return payload;
};

export const decodeSharedClip = (value: string): SharedClipPayload | null => {
  if (!value) return null;
  const trimmed = value.trim();

  // New links carry the compact token. Older links carry encoded JSON; keep
  // reading those so clips already in chats still open.
  const token =
    decodeClipToken(trimmed) ??
    (trimmed.includes("%")
      ? decodeClipToken(safeDecodeURIComponent(trimmed))
      : null);
  if (token) return sharedPayloadFromToken(token);

  try {
    let raw = trimmed;
    if (!raw.trimStart().startsWith("{")) raw = safeDecodeURIComponent(raw);
    const data = JSON.parse(raw) as Partial<SharedClipPayload>;
    if (
      data?.v !== 1 ||
      typeof data.title !== "string" ||
      typeof data.start !== "number" ||
      typeof data.end !== "number" ||
      !Number.isFinite(data.start) ||
      !Number.isFinite(data.end)
    ) {
      return null;
    }
    return {
      ...data,
      title: data.title.trim() || "Shared clip",
      start: Math.max(0, data.start),
      end: Math.max(data.start + 1, data.end),
    } as SharedClipPayload;
  } catch {
    return null;
  }
};

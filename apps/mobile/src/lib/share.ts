import { Share } from "react-native";
import { magnetFromHash } from "@/services/torrents/magnet";
import type { Clip } from "@/stores/clipsStore";
import {
  type ClipTokenPayload,
  decodeClipToken,
  encodeClipToken,
} from "./shareClipToken";

// Shared links use short, readable paths on the Cue site. The site turns the
// path into a link preview from TMDB metadata, then hands the link to the app
// with the cue:// scheme.
export const SHARE_ORIGIN = "https://cue.karume.one";
const CLIP_PAGE = `${SHARE_ORIGIN}/clip/`;

// Show URLs use a short readable slug plus the TMDB id. The id suffix keeps
// every show's slug unique even when two shows have the same title, and the
// website can recover the TMDB id without a lookup table.
const SHOW_SLUG_MAX_LENGTH = 48;

const slugify = (value: string): string =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/['\u2019]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const showSlug = (
  title: string | undefined,
  id: number | string,
): string => {
  const idPart = String(id).replace(/\D/g, "") || "0";
  const titleBudget = Math.max(1, SHOW_SLUG_MAX_LENGTH - idPart.length - 1);
  let base = slugify(title ?? "")
    .slice(0, titleBudget)
    .replace(/-+$/g, "");
  if (!base) base = "show";
  return `${base}-${idPart}`;
};

export const mediaPath = (
  type: "movie" | "tv",
  id: number | string,
  season?: number,
  episode?: number,
  title?: string,
): string => {
  const kind = type === "tv" ? "tv" : "movie";
  const ref = kind === "tv" ? showSlug(title, id) : String(id);
  const base = `/${kind}/${ref}`;
  if (kind !== "tv" || season == null || episode == null) return base;
  return `${base}/s${season}e${episode}`;
};

export const shareUrlFor = (path: string): string => {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${SHARE_ORIGIN}${clean}`;
};

/** Opens the system share sheet with a title and a link that opens the app. */
export const shareMedia = async (options: {
  title: string;
  path: string;
  note?: string;
}): Promise<void> => {
  const { title, path, note } = options;
  const lines = [title, note, shareUrlFor(path)].filter(Boolean);
  try {
    await Share.share({
      title,
      message: lines.join("\n"),
    });
  } catch (error) {
    console.warn("[share] could not open the share sheet", error);
  }
};

// A shared clip carries only what the app needs to play the moment. The title,
// poster and summary on the link preview come from TMDB on the site; the source
// magnet is rebuilt from the info hash, so it is not repeated in the link.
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

const safeDecodeURIComponent = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

const clipTokenPayload = (clip: Clip): ClipTokenPayload => {
  const start = Math.max(0, clip.startSeconds);
  const isPhoto = clip.kind === "photo";
  const end = isPhoto ? start + 2 : Math.max(start + 1, clip.endSeconds);
  return {
    title: clip.title,
    note: clip.note?.trim() || undefined,
    start,
    end,
    mode: clip.mode,
    hash: clip.hash,
    downloadId: clip.downloadId,
    fileIndex: clip.fileIndex,
    mediaType: clip.mediaType,
    tmdbId: clip.tmdbId,
    season: clip.season,
    episode: clip.episode,
  };
};

export const clipShareUrl = (clip: Clip): string =>
  `${CLIP_PAGE}${encodeClipToken(clipTokenPayload(clip))}`;

const sharedPayloadFromToken = (token: ClipTokenPayload): SharedClipPayload => {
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

/** Opens the share sheet with a link that plays the clip in Cue. */
export const shareClip = async (clip: Clip): Promise<void> => {
  const message = [clip.title, clip.note?.trim(), clipShareUrl(clip)]
    .filter(Boolean)
    .join("\n");
  try {
    await Share.share({ title: clip.title, message });
  } catch (error) {
    console.warn("[share] could not open the share sheet", error);
  }
};

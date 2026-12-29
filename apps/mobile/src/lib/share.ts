import { Share } from "react-native";
import { type ClipTokenPayload, encodeClipToken } from "@/lib/share-clip-token";
import { ShareMetaPayload } from "@/lib/share-helpers-2";
import type { Clip } from "@/stores/clips-store";

export { decodeSharedClip, SharedClipPayload } from "@/lib/share-helpers";
export { shareMetaForMovie } from "@/lib/share-helpers-2";
export { ShareMetaPayload };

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
  /** Preview details for the link card when the site cannot reach TMDB. */
  meta?: ShareMetaPayload;
}): Promise<void> => {
  const { title, path, note, meta } = options;
  const base = shareUrlFor(path);
  const url = meta
    ? `${base}?m=${encodeURIComponent(JSON.stringify(meta))}`
    : base;
  const lines = [title, note, url].filter(Boolean);
  try {
    await Share.share({
      title,
      message: lines.join("\n"),
    });
  } catch (error) {
    console.warn("[share] could not open the share sheet", error);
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

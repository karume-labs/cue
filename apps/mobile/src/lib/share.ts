import { Share } from "react-native";
import type { Clip } from "@/stores/clipsStore";
import type { Movie } from "@/types/movie";

// Shared links use the Cue site's /open page, which hands the link straight to
// the app (cue://media/...) and shows a download button when Cue is not
// installed. A link stays readable and clickable in any chat app.
const OPEN_PAGE = "https://cue.karume.one/open?to=";

// The link preview (title, synopsis, poster card) has to exist before anyone
// taps the link, and the site is static for robots. So the app packs the few
// fields the preview needs into the link itself. Short keys keep it small.
interface ShareMeta {
  n: string;
  k: "movie" | "tv";
  y?: number;
  r?: number;
  d?: number;
  g?: string;
  o?: string;
  p?: string;
  b?: string;
}

const clampText = (value: string, max: number): string =>
  value.replace(/\s+/g, " ").trim().slice(0, max);

const tmdbPath = (
  url: string | undefined,
  size: string,
): string | undefined => {
  if (!url) return undefined;
  const match = new RegExp(
    `image\\.tmdb\\.org/t/p/${size}(/[A-Za-z0-9_.-]+)$`,
  ).exec(url);
  return match?.[1];
};

export const shareMetaFor = (
  movie: Movie,
  title: string,
  overview?: string,
): ShareMeta => {
  const rating = movie.rating > 0 ? Math.round(movie.rating * 10) / 10 : 0;
  const genres = movie.genres?.filter(Boolean).join(", ") ?? "";
  const summary = clampText(overview || movie.summary || "", 600);
  const meta: ShareMeta = {
    n: clampText(title, 120),
    k: movie.mediaType,
  };
  if (movie.year > 0) meta.y = movie.year;
  if (rating > 0) meta.r = rating;
  if (movie.runtime > 0) meta.d = movie.runtime;
  if (genres) meta.g = clampText(genres, 80);
  if (summary) meta.o = summary;
  const poster = tmdbPath(
    movie.large_cover_image || movie.medium_cover_image,
    "(?:w500|w342|w780|original)",
  );
  if (poster) meta.p = poster;
  const backdrop = tmdbPath(movie.background_image, "(?:w780|w1280|original)");
  if (backdrop) meta.b = backdrop;
  return meta;
};

export const storyUrlFor = (path: string, meta?: ShareMeta): string => {
  const base = `${OPEN_PAGE}${encodeURIComponent(path)}`;
  if (!meta) return base;
  return `${base}&m=${encodeURIComponent(JSON.stringify(meta))}`;
};

export const mediaPath = (type: "movie" | "tv", id: number | string): string =>
  `/media/${type}/${id}`;

/** Opens the system share sheet with a title and a link that opens the app. */
export const shareMedia = async (options: {
  title: string;
  path: string;
  note?: string;
  movie?: Movie;
  /** Episode text, so an episode link previews its own summary. */
  overview?: string;
}): Promise<void> => {
  const { title, path, note, movie, overview } = options;
  const meta = movie ? shareMetaFor(movie, title, overview) : undefined;
  const lines = [title, note, storyUrlFor(path, meta)].filter(Boolean);
  try {
    await Share.share({
      title,
      message: lines.join("\n"),
    });
  } catch (error) {
    console.warn("[share] could not open the share sheet", error);
  }
};

// A shared clip carries its own data in the link: the title, the note, the
// moment, its media and the source to play it from. The /open page hands the
// data to the app, which opens the reel on that clip.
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

const CLIP_OPEN_PAGE = "https://cue.karume.one/open?clip=";

export const sharedClipPayload = (clip: Clip): SharedClipPayload => {
  const start = Math.max(0, clip.startSeconds);
  const isPhoto = clip.kind === "photo";
  return {
    v: 1,
    title: clip.title,
    note: clip.note?.trim() || undefined,
    start,
    end: isPhoto ? start + 2 : Math.max(start + 1, clip.endSeconds),
    kind: "video",
    mode: clip.mode,
    magnet: clip.magnet,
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
  `${CLIP_OPEN_PAGE}${encodeURIComponent(JSON.stringify(sharedClipPayload(clip)))}`;

export const decodeSharedClip = (value: string): SharedClipPayload | null => {
  if (!value) return null;
  try {
    let raw = value;
    if (!raw.trimStart().startsWith("{")) raw = decodeURIComponent(raw);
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

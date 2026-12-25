import { Share } from "react-native";
import type { Clip } from "@/stores/clipsStore";

// Shared links use the Cue site's /open page, which hands the link straight to
// the app (cue://media/...) and shows a download button when Cue is not
// installed. A link stays readable and clickable in any chat app.
const OPEN_PAGE = "https://cue.karume.one/open?to=";

export const storyUrlFor = (path: string): string =>
  `${OPEN_PAGE}${encodeURIComponent(path)}`;

export const mediaPath = (type: "movie" | "tv", id: number | string): string =>
  `/media/${type}/${id}`;

/** Opens the system share sheet with a title and a link that opens the app. */
export const shareMedia = async (options: {
  title: string;
  path: string;
  note?: string;
}): Promise<void> => {
  const { title, path, note } = options;
  const lines = [title, note, storyUrlFor(path)].filter(Boolean);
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

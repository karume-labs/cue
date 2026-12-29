import {
  type MediaLoadRequest,
  MediaStreamType,
} from "react-native-google-cast";
import type { SubtitleTrackOption } from "@/features/player/components/SubtitleSheet";
import type { Movie } from "@/types/movie";
import TorrentDaemon from "~/modules/torrent-daemon";

export const forDevice = (url: string): string => {
  if (!url.includes("127.0.0.1")) return url;
  try {
    const ip = TorrentDaemon.getLanIP();
    if (typeof ip === "string" && ip.length > 0) {
      return url.replace("127.0.0.1", ip);
    }
  } catch {
    // An older build of the module has no such call.
  }
  return url;
};

export interface CastSource {
  url: string;
  contentType: string;
  fileName: string | null;
}

export const resolveFileCastURL = (filePath: string): CastSource => {
  // File serving is synchronous - the LAN server serves files directly.
  const url = forDevice(TorrentDaemon.getLanFileURL(filePath));
  const fileName = filePath.split("/").pop() ?? null;
  return { url, contentType: contentTypeForName(fileName), fileName };
};

export const contentTypeForName = (name: string | null): string => {
  const ext = name?.toLowerCase().split(".").pop();
  switch (ext) {
    case "mp4":
    case "m4v":
    case "mov":
      return "video/mp4";
    case "mkv":
      return "video/x-matroska";
    case "webm":
      return "video/webm";
    case "avi":
      return "video/x-msvideo";
    case "ts":
      return "video/mp2t";
    case "flv":
      return "video/x-flv";
    default:
      return "video/mp4";
  }
};

export interface CastMediaOptions {
  movie: Movie;
  url: string;
  /** The real container of the file; the URL itself has no extension. */
  contentType?: string;
  subtitleTracks?: SubtitleTrackOption[];
  startTime?: number;
}

export const buildMediaRequest = (
  options: CastMediaOptions,
): MediaLoadRequest => {
  const { movie, url, contentType, subtitleTracks, startTime } = options;

  return {
    autoplay: true,
    startTime: startTime ?? 0,
    mediaInfo: {
      contentUrl: url,
      contentType: contentType ?? guessContentType(url),
      streamType: MediaStreamType.BUFFERED,
      streamDuration: movie.runtime * 60,
      metadata: {
        type: "movie",
        title: movie.title,
        studio: movie.year ? String(movie.year) : undefined,
        images: movie.large_cover_image
          ? [{ url: movie.large_cover_image }]
          : undefined,
      },
      // Subtitle tracks are passed as media tracks so the receiver can
      // display them. These are text tracks only - the Default Media
      // Receiver supports subtitle text tracks natively.
      mediaTracks: subtitleTracks
        ?.filter((t) => t.id !== "off")
        .map((t, i) => ({
          id: i + 1,
          type: "text" as const,
          subtype: "subtitles" as const,
          name: t.label,
          contentId: t.detail ?? "",
          language: "",
        })),
    },
  };
};

export const guessContentType = (url: string): string => {
  // A query string can follow the name; it is not part of the extension.
  const path = url.split("?")[0] ?? url;
  const ext = path.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "mp4":
    case "m4v":
      return "video/mp4";
    case "mkv":
      return "video/x-matroska";
    case "webm":
      return "video/webm";
    case "avi":
      return "video/x-msvideo";
    case "ts":
      return "video/mp2t";
    default:
      return "video/mp4";
  }
};

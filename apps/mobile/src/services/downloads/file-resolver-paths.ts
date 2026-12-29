import { Directory, File } from "expo-file-system";
import type { MovieTorrent } from "@/types/movie";

export const VIDEO_EXTENSIONS = [
  ".mp4",
  ".mkv",
  ".avi",
  ".mov",
  ".webm",
  ".m4v",
  ".flv",
  ".ts",
];

export const SUBTITLE_EXTENSIONS = [".srt", ".vtt"];

export const isVideoPath = (path: string): boolean =>
  VIDEO_EXTENSIONS.some((ext) => path.toLowerCase().endsWith(ext));

export const isSubtitlePath = (path: string): boolean =>
  SUBTITLE_EXTENSIONS.some((ext) => path.toLowerCase().endsWith(ext));

export const findVideoFiles = (dir: Directory): File[] => {
  const results: File[] = [];
  try {
    for (const item of dir.list()) {
      if (item instanceof Directory) {
        results.push(...findVideoFiles(item));
      } else if (item instanceof File && isVideoPath(item.uri)) {
        results.push(item);
      }
    }
  } catch {
    // ignore unreadable directories
  }
  return results;
};

export const decodeMagnetName = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

export const nameTokens = (torrent: MovieTorrent): string[] => {
  const dn = torrent.magnet?.match(/[?&]dn=([^&]+)/)?.[1];
  const name = dn ? decodeMagnetName(dn) : torrent.label || torrent.hash;
  return [
    ...new Set(
      name
        .toLowerCase()
        .replace(/\.[a-z0-9]{2,4}$/i, "")
        .split(/[^a-z0-9]+/)
        .filter((token) => token.length >= 5),
    ),
  ];
};

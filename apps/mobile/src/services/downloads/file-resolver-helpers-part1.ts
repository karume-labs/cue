import { File } from "expo-file-system";
import type { DownloadState } from "@/features/shared/store/types";
import { resolveLocalVideoPath } from "@/services/downloads/file-resolver-helpers-part2";
import {
  decodeMagnetName,
  findVideoFiles,
  isSubtitlePath,
  isVideoPath,
  nameTokens,
  SUBTITLE_EXTENSIONS,
  VIDEO_EXTENSIONS,
} from "@/services/downloads/file-resolver-paths";

export {
  decodeMagnetName,
  findVideoFiles,
  isSubtitlePath,
  isVideoPath,
  nameTokens,
  SUBTITLE_EXTENSIONS,
  VIDEO_EXTENSIONS,
};

export const resolveLocalSubtitlePath = async (
  videoUri?: string,
): Promise<string | undefined> => {
  if (!videoUri) return undefined;
  try {
    const videoFile = new File(videoUri);
    const parent = videoFile.parentDirectory;
    if (!parent.exists) return undefined;
    const candidates = parent
      .list()
      .filter(
        (item): item is File =>
          item instanceof File && isSubtitlePath(item.uri),
      );
    if (candidates.length === 0) return undefined;
    const base = videoFile.name.replace(/\.[a-z0-9]{2,4}$/i, "").toLowerCase();
    const matched = candidates.find((file) =>
      file.name.toLowerCase().includes(base),
    );
    return (matched ?? candidates[0]).uri;
  } catch {
    return undefined;
  }
};

export const resolveCompletedFiles = async (download: DownloadState) => {
  const localVideoPath = await resolveLocalVideoPath(
    download.movie,
    download.torrentFileName,
  );
  const localSubtitlePath = await resolveLocalSubtitlePath(localVideoPath);
  return { localVideoPath, localSubtitlePath };
};

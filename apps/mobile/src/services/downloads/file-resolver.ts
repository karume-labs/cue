import type { DownloadState } from "@/features/shared/store/types";
import { resolveLocalVideoPath } from "@/services/downloads/file-resolver-helpers";

export { resolveCompletedFiles } from "@/services/downloads/file-resolver-helpers";

// Resolves the file:// URI of a download's video, re-locating it on disk if it
// wasn't captured at completion time.
export const resolveDownloadFileUri = async (
  download: DownloadState,
): Promise<string | undefined> => {
  if (download.localVideoPath) return download.localVideoPath;
  return resolveLocalVideoPath(download.movie, download.torrentFileName);
};

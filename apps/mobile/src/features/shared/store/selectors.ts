import type { DownloadState } from "@/features/shared/store/types";

// ── Selectors for per-media download aggregation ─────────────
// A media title (movie or show) can have several download entries, one per
// torrent (episode, season pack, quality). These helpers aggregate them.

export const downloadsForMedia = (
  downloads: Record<string, DownloadState>,
  mediaId: string,
): DownloadState[] =>
  Object.values(downloads).filter((download) => download.movie.id === mediaId);

export const isMediaDownloaded = (
  downloads: Record<string, DownloadState>,
  mediaId: string,
): boolean =>
  downloadsForMedia(downloads, mediaId).some(
    (download) => download.state === "complete",
  );

// Progress and speed change once a second while a download runs. Screens that
// only care about which downloads exist or their state subscribe to these
// signatures, so a progress tick does not re-render the whole list.
export const downloadStatesSignature = (
  downloads: Record<string, DownloadState>,
): string => {
  let signature = "";
  for (const key in downloads) {
    const d = downloads[key];
    signature += `${d.id}:${d.state}:${d.localVideoPath ?? ""}:${d.localSubtitlePath ?? ""}|`;
  }
  return signature;
};

export const completedDownloadsSignature = (
  downloads: Record<string, DownloadState>,
): string => {
  let signature = "";
  for (const key in downloads) {
    const d = downloads[key];
    if (d.state === "complete") signature += `${d.id}|`;
  }
  return signature;
};

export const selectDownloadStatesSignature = (state: {
  downloads: Record<string, DownloadState>;
}): string => downloadStatesSignature(state.downloads);

export const selectCompletedDownloadsSignature = (state: {
  downloads: Record<string, DownloadState>;
}): string => completedDownloadsSignature(state.downloads);

import { File } from "expo-file-system";
import type { DownloadState } from "@/features/shared/store/types";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { syncDownloadNotifications } from "@/services/downloads/notifications";
import type { ProgressPoller } from "@/services/downloads/progress-poller";
import { normalizeInfoHash } from "@/services/torrents/magnet";
import TorrentDaemon from "~/modules/torrent-daemon";

export {
  resumeDownload,
  resumeDownloadOnDaemon,
} from "@/services/downloads/download-controls-helpers";

// The daemon forgets torrents across an app/daemon restart, so a download
// saved in the store may already have no matching torrent. That is not a
// delete failure: the row still goes away.
const isTorrentNotFound = (error: unknown): boolean => {
  const message = error instanceof Error ? error.message : String(error);
  return /torrent not found/i.test(message);
};

const removeLocalDownloadFiles = (download: DownloadState) => {
  for (const uri of [download.localVideoPath, download.localSubtitlePath]) {
    if (!uri) continue;
    try {
      const file = new File(uri);
      if (file.exists) file.delete();
    } catch {
      // Best-effort cleanup; the store entry still goes away.
    }
  }
};

const deleteTorrentData = async (hash: string, download: DownloadState) => {
  try {
    await TorrentDaemon.deleteTorrent(hash);
  } catch (error) {
    if (isTorrentNotFound(error)) {
      removeLocalDownloadFiles(download);
      return;
    }
    console.error("Failed to delete torrent data:", error);
  }
};

// Daemon-only pause. The public pauseDownload updates the store first so the
// row and the notifications change before this native call ends.
export const pauseTorrent = async (download: DownloadState) => {
  const torrent = download.movie.torrents?.[0];
  if (!torrent) return;
  const hash = normalizeInfoHash(torrent.hash);
  try {
    // A per-file download only disables that file so the other episodes of
    // the pack keep downloading.
    if (download.torrentFileIndex != null) {
      await TorrentDaemon.setFileEnabled(
        hash,
        download.torrentFileIndex,
        false,
      );
    } else {
      await TorrentDaemon.pause(hash);
    }
  } catch (error) {
    console.error("Failed to pause download:", error);
  }
};

export const pauseDownload = async (
  downloadId: string,
  poller: ProgressPoller,
) => {
  poller.clear(downloadId);

  const download = useAppStore.getState().downloads[downloadId];
  if (!download) return;

  // Reflect the pause right away so the list and notification agree even if
  // the daemon has already forgotten this torrent.
  useAppStore.getState().updateDownloadState(downloadId, {
    state: "paused",
    speed: 0,
  });
  void syncDownloadNotifications();

  await pauseTorrent(download);
};

export const cancelDownload = async (
  downloadId: string,
  poller: ProgressPoller,
) => {
  poller.clear(downloadId);

  const download = useAppStore.getState().downloads[downloadId];
  if (!download) {
    void syncDownloadNotifications();
    return;
  }

  // Optimistic: remove the row and its notification at once, then clean up
  // the daemon and files on disk in the background of this call.
  useAppStore.getState().removeDownload(downloadId);
  void syncDownloadNotifications();

  const torrent = download.movie.torrents?.[0];
  if (!torrent) return;

  const hash = normalizeInfoHash(torrent.hash);
  if (download.torrentFileIndex != null) {
    // Remove only this file from the torrent; when the last selected file goes,
    // drop the torrent and its on-disk data directory so removing a download
    // actually reclaims storage.
    try {
      const remaining = await TorrentDaemon.setFileEnabled(
        hash,
        download.torrentFileIndex,
        false,
      );
      if (remaining === 0) {
        await deleteTorrentData(hash, download);
      }
    } catch (error) {
      if (isTorrentNotFound(error)) {
        removeLocalDownloadFiles(download);
      } else {
        console.error("Failed to disable torrent file:", error);
      }
    }
  } else {
    await deleteTorrentData(hash, download);
  }
};

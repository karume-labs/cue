import { File } from "expo-file-system";
import type { DownloadState } from "@/features/shared/store/types";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { ensureTorrentDaemon } from "@/services/daemon";
import { syncDownloadNotifications } from "@/services/downloads/notifications";
import type { ProgressPoller } from "@/services/downloads/ProgressPoller";
import { magnetFromHash, normalizeInfoHash } from "@/services/torrents/magnet";
import TorrentDaemon from "~/modules/torrent-daemon";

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

// Daemon-only resume. Returns false when the download stays paused. The store
// changes are made here so resume all can reuse the same error handling.
export const resumeDownloadOnDaemon = async (
  download: DownloadState,
  poller: ProgressPoller,
): Promise<boolean> => {
  const downloadId = download.id;
  const torrent = download.movie.torrents?.[0];
  if (!torrent) {
    // resume all sets the optimistic state before this check, so put the row
    // back to paused when there is nothing the daemon can resume.
    useAppStore.getState().updateDownloadState(downloadId, {
      state: "paused",
      speed: 0,
    });
    return false;
  }

  const hash = normalizeInfoHash(torrent.hash);
  const fileIndex = download.torrentFileIndex;
  let infoHash = hash;

  try {
    await ensureTorrentDaemon();
    try {
      if (fileIndex != null) {
        await TorrentDaemon.setFileEnabled(hash, fileIndex, true);
      } else {
        await TorrentDaemon.resume(hash);
      }
    } catch (error) {
      // The daemon can lose its torrent after the app process is restarted.
      // Re-add the magnet so resume still works instead of leaving the entry
      // stuck on paused forever.
      console.warn("Direct resume failed, re-adding torrent:", error);
      useAppStore.getState().updateDownloadState(downloadId, {
        state: "queued",
        speed: 0,
      });
      void syncDownloadNotifications();

      const magnet =
        torrent.magnet ?? magnetFromHash(hash, download.movie.title);
      infoHash =
        fileIndex != null
          ? await TorrentDaemon.addMagnetFile(magnet, fileIndex)
          : await TorrentDaemon.addMagnet(magnet);
    }
  } catch (error) {
    console.error("Failed to resume download:", error);
    // Nothing was restarted, so put the row back to paused instead of leaving
    // it queued or downloading.
    useAppStore.getState().updateDownloadState(downloadId, {
      state: "paused",
      speed: 0,
    });
    void syncDownloadNotifications();
    return false;
  }

  useAppStore.getState().updateDownloadState(downloadId, {
    state: "downloading",
  });
  poller.start(downloadId, normalizeInfoHash(infoHash), fileIndex ?? undefined);
  void syncDownloadNotifications();
  return true;
};

export const resumeDownload = async (
  downloadId: string,
  poller: ProgressPoller,
) => {
  const download = useAppStore.getState().downloads[downloadId];
  if (!download) return;

  const torrent = download.movie.torrents?.[0];
  if (!torrent) return;

  poller.clear(downloadId);
  // Optimistic: the row switches to Downloading at once. If the daemon fails,
  // resumeDownloadOnDaemon puts it back to Paused.
  useAppStore.getState().updateDownloadState(downloadId, {
    state: "downloading",
    speed: 0,
  });
  void syncDownloadNotifications();

  await resumeDownloadOnDaemon(download, poller);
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

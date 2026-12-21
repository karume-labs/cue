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
  await syncDownloadNotifications();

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

export const resumeDownload = async (
  downloadId: string,
  poller: ProgressPoller,
) => {
  const download = useAppStore.getState().downloads[downloadId];
  if (!download) return;

  const torrent = download.movie.torrents?.[0];
  if (!torrent) return;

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
      await syncDownloadNotifications();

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
    // it queued.
    useAppStore.getState().updateDownloadState(downloadId, {
      state: "paused",
      speed: 0,
    });
    await syncDownloadNotifications();
    return;
  }

  useAppStore.getState().updateDownloadState(downloadId, {
    state: "downloading",
  });
  poller.start(downloadId, normalizeInfoHash(infoHash), fileIndex ?? undefined);
  await syncDownloadNotifications();
};

export const cancelDownload = async (
  downloadId: string,
  poller: ProgressPoller,
) => {
  poller.clear(downloadId);

  const download = useAppStore.getState().downloads[downloadId];
  if (download) {
    const torrent = download.movie.torrents?.[0];
    if (torrent) {
      const hash = normalizeInfoHash(torrent.hash);
      if (download.torrentFileIndex != null) {
        // Remove only this file from the torrent; when the last selected
        // file goes, drop the torrent and its on-disk data directory so
        // removing a download actually reclaims storage.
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
    }
  }

  useAppStore.getState().removeDownload(downloadId);
  await syncDownloadNotifications();
};

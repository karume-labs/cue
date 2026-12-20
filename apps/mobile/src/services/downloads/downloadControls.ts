import { useAppStore } from "@/features/shared/store/useAppStore";
import { ensureTorrentDaemon } from "@/services/daemon";
import { syncDownloadNotifications } from "@/services/downloads/notifications";
import type { ProgressPoller } from "@/services/downloads/ProgressPoller";
import { magnetFromHash, normalizeInfoHash } from "@/services/torrents/magnet";
import TorrentDaemon from "~/modules/torrent-daemon";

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
            await TorrentDaemon.deleteTorrent(hash).catch((error) => {
              console.error("Failed to delete torrent data:", error);
            });
          }
        } catch (error) {
          console.error("Failed to disable torrent file:", error);
        }
      } else {
        await TorrentDaemon.deleteTorrent(hash).catch((error) => {
          console.error("Failed to delete torrent data:", error);
        });
      }
    }
  }

  useAppStore.getState().removeDownload(downloadId);
  await syncDownloadNotifications();
};

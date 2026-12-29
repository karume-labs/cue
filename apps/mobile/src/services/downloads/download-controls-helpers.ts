import type { DownloadState } from "@/features/shared/store/types";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { ensureTorrentDaemon } from "@/services/daemon";
import { syncDownloadNotifications } from "@/services/downloads/notifications";
import type { ProgressPoller } from "@/services/downloads/progress-poller";
import { magnetFromHash, normalizeInfoHash } from "@/services/torrents/magnet";
import TorrentDaemon from "~/modules/torrent-daemon";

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

import { useAppStore } from "@/features/shared/store/use-app-store";
import type { DownloadManager } from "@/services/downloads/download-manager-types";
import { syncDownloadNotifications } from "@/services/downloads/notifications";
import TorrentDaemon from "~/modules/torrent-daemon";

export const startTask = (
  manager: DownloadManager,
  key: string,
  magnet: string,
  fileIndex?: number,
): (() => Promise<void>) => {
  return async () => {
    // The row may have been paused, removed, or finished before its turn
    // came. Leave the daemon alone in that case.
    if (useAppStore.getState().downloads[key]?.state !== "queued") return;
    try {
      await manager.ensureDaemonStarted();
      // Check again after the await: the row can change while the daemon
      // starts.
      if (useAppStore.getState().downloads[key]?.state !== "queued") return;
      const infoHash =
        fileIndex != null
          ? await TorrentDaemon.addMagnetFile(magnet, fileIndex)
          : await TorrentDaemon.addMagnet(magnet);
      if (useAppStore.getState().downloads[key]?.state !== "queued") {
        return;
      }
      useAppStore.getState().updateDownloadState(key, {
        state: "downloading",
      });
      manager.poller.start(key, infoHash, fileIndex);
      void syncDownloadNotifications();
    } catch (e) {
      console.error("Failed to add magnet:", e);
      if (useAppStore.getState().downloads[key]?.state === "queued") {
        useAppStore.getState().removeDownload(key);
        void syncDownloadNotifications();
      }
      throw e;
    }
  };
};

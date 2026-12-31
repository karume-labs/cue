import type { DownloadState } from "@/features/shared/store/types";
import { useAppStore } from "@/features/shared/store/use-app-store";
import {
  pauseTorrent,
  resumeDownloadOnDaemon,
} from "@/services/downloads/download-controls";
import type { DownloadManager } from "@/services/downloads/download-manager-types";
import { syncDownloadNotifications } from "@/services/downloads/notifications";

// Going offline pauses every running download and remembers it, so the
// automatic pause is not mixed up with a pause the reader chose.
export const pauseForOffline = async (manager: DownloadManager) => {
  const active = Object.values(useAppStore.getState().downloads).filter(
    (download) => download.state === "downloading",
  );
  if (active.length === 0) return;
  for (const download of active) {
    manager.offlinePaused.add(download.id);
    manager.poller.clear(download.id);
    useAppStore.getState().updateDownloadState(download.id, {
      state: "paused",
      speed: 0,
    });
  }
  void syncDownloadNotifications();
  for (const download of active) {
    await pauseTorrent(download);
  }
};

// Back on WiFi: continue only the downloads that were running before the
// connection dropped. Downloads the reader paused stay paused.
export const resumeAfterWifi = async (manager: DownloadManager) => {
  const ids = Array.from(manager.offlinePaused);
  manager.offlinePaused.clear();
  const downloads = useAppStore.getState().downloads;
  const paused = ids
    .map((id) => downloads[id])
    .filter(
      (download): download is DownloadState => download?.state === "paused",
    );
  if (paused.length === 0) return;

  if (manager.oneAtATime()) {
    for (const download of paused) {
      useAppStore.getState().updateDownloadState(download.id, {
        state: "queued",
        speed: 0,
      });
      manager.queueResume(download.id);
    }
    void syncDownloadNotifications();
    manager.pump();
    return;
  }

  for (const download of paused) {
    useAppStore.getState().updateDownloadState(download.id, {
      state: "downloading",
      speed: 0,
    });
  }
  void syncDownloadNotifications();
  for (const download of paused) {
    await resumeDownloadOnDaemon(download, manager.poller);
  }
};

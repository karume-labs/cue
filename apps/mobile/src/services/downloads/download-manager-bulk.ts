import { useAppStore } from "@/features/shared/store/use-app-store";
import {
  pauseTorrent,
  resumeDownloadOnDaemon,
} from "@/services/downloads/download-controls";
import type { DownloadManager } from "@/services/downloads/download-manager-types";
import { syncDownloadNotifications } from "@/services/downloads/notifications";

export const pauseAllDownloads = async (manager: DownloadManager) => {
  if (manager.bulkAction) return manager.bulkAction;
  manager.offlinePaused.clear();
  const active = Object.values(useAppStore.getState().downloads).filter(
    (download) =>
      download.state === "downloading" || download.state === "queued",
  );
  if (active.length === 0) return;
  for (const download of active) {
    manager.pendingStarts.delete(download.id);
    manager.poller.clear(download.id);
    useAppStore.getState().updateDownloadState(download.id, {
      state: "paused",
      speed: 0,
    });
  }
  void syncDownloadNotifications();
  const run = (async () => {
    for (const download of active) {
      await pauseTorrent(download);
    }
  })().finally(() => {
    if (manager.bulkAction === run) manager.bulkAction = null;
  });
  manager.bulkAction = run;
  return run;
};

export const resumeAllDownloads = async (manager: DownloadManager) => {
  if (manager.bulkAction) return manager.bulkAction;
  manager.offlinePaused.clear();
  const paused = Object.values(useAppStore.getState().downloads).filter(
    (download) => download.state === "paused",
  );
  if (paused.length === 0) return;
  if (manager.oneAtATime()) {
    // One at a time: queue every paused row; the pump starts them in order.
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
  const run = (async () => {
    for (const download of paused) {
      await resumeDownloadOnDaemon(download, manager.poller);
    }
  })().finally(() => {
    if (manager.bulkAction === run) manager.bulkAction = null;
  });
  manager.bulkAction = run;
  return run;
};

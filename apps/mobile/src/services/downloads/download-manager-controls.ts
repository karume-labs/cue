import { useAppStore } from "@/features/shared/store/use-app-store";
import {
  cancelDownload as cancelDownloadControl,
  pauseDownload as pauseDownloadControl,
  resumeDownload as resumeDownloadControl,
} from "@/services/downloads/download-controls";
import type { DownloadManager } from "@/services/downloads/download-manager-types";
import { syncDownloadNotifications } from "@/services/downloads/notifications";

export const pauseDownload = async (
  manager: DownloadManager,
  downloadId: string,
) => {
  manager.pendingStarts.delete(downloadId);
  manager.offlinePaused.delete(downloadId);
  await pauseDownloadControl(downloadId, manager.poller);
  manager.pump();
};

export const resumeDownload = async (
  manager: DownloadManager,
  downloadId: string,
) => {
  manager.offlinePaused.delete(downloadId);
  if (!manager.oneAtATime()) {
    await resumeDownloadControl(downloadId, manager.poller);
    return;
  }
  // One at a time: take the single slot now, or wait in the queue.
  const task = async () => {
    await resumeDownloadControl(downloadId, manager.poller);
  };
  const running = manager.runExclusive(downloadId, task);
  if (running) {
    await running;
    return;
  }
  const download = useAppStore.getState().downloads[downloadId];
  if (!download || download.state === "complete") return;
  useAppStore.getState().updateDownloadState(downloadId, {
    state: "queued",
    speed: 0,
  });
  void syncDownloadNotifications();
  manager.queueResume(downloadId);
};

export const cancelDownload = async (
  manager: DownloadManager,
  downloadId: string,
) => {
  manager.pendingStarts.delete(downloadId);
  manager.offlinePaused.delete(downloadId);
  await cancelDownloadControl(downloadId, manager.poller);
  manager.pump();
};

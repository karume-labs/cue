import { useAppStore } from "@/features/shared/store/use-app-store";
import { resumeDownloadOnDaemon } from "@/services/downloads/download-controls";
import type { DownloadManager } from "@/services/downloads/download-manager-types";
import { getDownloadsStoragePath } from "@/services/storage-location";
import TorrentDaemon from "~/modules/torrent-daemon";

export const holdSlot = (
  manager: DownloadManager,
  key: string,
  task: () => Promise<void>,
): Promise<void> => {
  manager.activeStarts.add(key);
  return task().finally(() => {
    manager.activeStarts.delete(key);
    manager.pump();
  });
};

export const pump = (manager: DownloadManager) => {
  if (!manager.oneAtATime() || manager.hasRunningDownload()) return;
  for (const [key, task] of manager.pendingStarts) {
    manager.pendingStarts.delete(key);
    const state = useAppStore.getState().downloads[key]?.state;
    if (state !== "queued") continue;
    // Take the slot before any await, so no other start can run beside it.
    void manager.holdSlot(key, task).catch((error) => {
      console.error("Queued download failed:", error);
    });
    return;
  }
};

export const runExclusive = (
  manager: DownloadManager,
  key: string,
  task: () => Promise<void>,
): Promise<void> | null => {
  if (manager.oneAtATime()) {
    if (manager.hasRunningDownload()) return null;
    return manager.holdSlot(key, task);
  }
  return manager.holdSlot(key, task);
};

export const queueResume = (manager: DownloadManager, downloadId: string) => {
  manager.pendingStarts.set(downloadId, async () => {
    const latest = useAppStore.getState().downloads[downloadId];
    if (latest?.state !== "queued") return;
    await resumeDownloadOnDaemon(latest, manager.poller);
  });
};

export const ensureDaemonStarted = async (manager: DownloadManager) => {
  if (!manager.daemonStarted) {
    const storagePath = getDownloadsStoragePath();
    await TorrentDaemon.startDaemon(storagePath);
    manager.daemonStarted = true;
  }
};

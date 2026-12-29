import { useAppStore } from "@/features/shared/store/use-app-store";
import { pauseTorrent } from "@/services/downloads/download-controls";
import type { DownloadManager } from "@/services/downloads/download-manager-types";
import { syncDownloadNotifications } from "@/services/downloads/notifications";
import { reconcileDownloads as reconcileDownloadsCore } from "@/services/downloads/reconcile";
import TorrentDaemon from "~/modules/torrent-daemon";

export const enforceDownloadMode = async (manager: DownloadManager) => {
  if (!manager.oneAtATime()) {
    if (manager.pendingStarts.size === 0) return;
    const waiting = Array.from(manager.pendingStarts.entries());
    manager.pendingStarts.clear();
    let started = 0;
    for (const [key, task] of waiting) {
      const state = useAppStore.getState().downloads[key]?.state;
      // Skip paused, removed, or complete rows without touching the daemon.
      if (state !== "queued") continue;
      started += 1;
      void task().catch((error) => {
        console.error("Queued download failed:", error);
      });
    }
    if (started > 0) void syncDownloadNotifications();
    return;
  }
  const running = Object.values(useAppStore.getState().downloads).filter(
    (download) => download.state === "downloading",
  );
  if (running.length <= 1) {
    // Nothing to pause, but queued rows still need a turn if the slot is free.
    manager.pump();
    return;
  }
  for (const extra of running.slice(1)) {
    manager.poller.clear(extra.id);
    useAppStore.getState().updateDownloadState(extra.id, {
      state: "paused",
      speed: 0,
    });
    await pauseTorrent(extra);
    useAppStore.getState().updateDownloadState(extra.id, {
      state: "queued",
      speed: 0,
    });
    manager.queueResume(extra.id);
  }
  void syncDownloadNotifications();
  manager.pump();
};

export const stopDaemon = async (manager: DownloadManager) => {
  if (!manager.daemonStarted) return;
  await TorrentDaemon.stopDaemon().catch(() => {});
  manager.daemonStarted = false;
};

export const reconcileDownloads = async (manager: DownloadManager) => {
  await reconcileDownloadsCore({
    ensureDaemonStarted: () => manager.ensureDaemonStarted(),
    poller: manager.poller,
    oneAtATime: manager.oneAtATime,
  });
  // Queued rows restored from disk wait for their turn. Give each a resume
  // task, so the pump starts them one after another after a restart.
  if (manager.oneAtATime()) {
    for (const download of Object.values(useAppStore.getState().downloads)) {
      if (download.state !== "queued") continue;
      if (manager.pendingStarts.has(download.id)) continue;
      manager.queueResume(download.id);
    }
  }
  // A saved mode of one at a time must also hold after a restart or a
  // foreground return that found several downloads running.
  await manager.enforceDownloadMode();
  manager.pump();
};

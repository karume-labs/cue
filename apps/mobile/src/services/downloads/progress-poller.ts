import { useAppStore } from "@/features/shared/store/use-app-store";
import { DownloadRate } from "@/lib/download-rate";
import { resolveCompletedFiles } from "@/services/downloads/file-resolver";
import { syncDownloadNotifications } from "@/services/downloads/notifications";
import TorrentDaemon from "~/modules/torrent-daemon";

// Polls the daemon once a second for a download's progress/speed, marks it
// complete and resolves its on-disk files when it reaches 100%. The daemon
// owns the smoothed rate; if its stats are unavailable, the shared
// DownloadRate meter smooths the byte delta from progress instead.
export class ProgressPoller {
  private activeIntervals: Record<string, ReturnType<typeof setInterval>> = {};

  constructor(private onIdle?: () => void) {}

  start(downloadId: string, infoHash: string, fileIndex?: number) {
    this.clear(downloadId);

    const fallbackRate = new DownloadRate();

    this.activeIntervals[downloadId] = setInterval(async () => {
      const state = useAppStore.getState();
      const download = state.downloads[downloadId];

      if (download?.state !== "downloading") {
        this.clear(downloadId);
        this.onIdle?.();
        return;
      }

      let progress = download.progress;
      let speed = download.speed;
      let statsReady = false;
      try {
        const raw =
          fileIndex != null
            ? TorrentDaemon.getFileTorrentStats(infoHash, fileIndex)
            : TorrentDaemon.getTorrentStats(infoHash);
        if (raw && raw !== "{}") {
          const stats = JSON.parse(raw) as {
            progress?: unknown;
            download_speed?: unknown;
          };
          if (
            typeof stats.progress === "number" &&
            Number.isFinite(stats.progress) &&
            typeof stats.download_speed === "number" &&
            Number.isFinite(stats.download_speed)
          ) {
            progress = Math.min(1, Math.max(0, stats.progress));
            speed = Math.max(0, stats.download_speed);
            statsReady = true;
          }
        }
      } catch {
        // Stats JSON unavailable; use the shared fallback rate below.
      }

      if (!statsReady) {
        const totalBytes = download.totalBytes ?? 0;
        if (totalBytes > 0) {
          speed = fallbackRate.observe(
            Math.round(progress * totalBytes),
            Date.now(),
          );
        }
      }

      if (progress >= 1.0) {
        this.clear(downloadId);

        const { localVideoPath, localSubtitlePath } =
          await resolveCompletedFiles(download);
        fallbackRate.reset();

        useAppStore.getState().updateDownloadState(downloadId, {
          progress: 1.0,
          state: "complete",
          speed: 0,
          localVideoPath,
          localSubtitlePath,
        });
        await syncDownloadNotifications();
        // A finished download frees the slot for the next queued one.
        this.onIdle?.();
      } else if (progress !== download.progress || speed !== download.speed) {
        useAppStore.getState().updateDownloadState(downloadId, {
          progress: progress,
          speed: speed,
        });
      }
    }, 1000);
  }

  clear(downloadId: string) {
    if (this.activeIntervals[downloadId]) {
      clearInterval(this.activeIntervals[downloadId]);
      delete this.activeIntervals[downloadId];
    }
  }
}

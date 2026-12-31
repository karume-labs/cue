import { useAppStore } from "@/features/shared/store/use-app-store";
import * as bulkOps from "@/services/downloads/download-manager-bulk";
import * as controlOps from "@/services/downloads/download-manager-controls";
import * as modeOps from "@/services/downloads/download-manager-mode";
import * as networkOps from "@/services/downloads/download-manager-network";
import * as runtimeOps from "@/services/downloads/download-manager-runtime";
import * as startOps from "@/services/downloads/download-manager-starts";
import * as taskOps from "@/services/downloads/download-manager-tasks";
import { ProgressPoller } from "@/services/downloads/progress-poller";

import type { Movie, MovieTorrent } from "@/types/movie";

export { downloadKey } from "@/services/downloads/download-key";

export class DownloadManager {
  poller = new ProgressPoller(() => this.pump());
  daemonStarted = false;
  bulkAction: Promise<void> | null = null;
  pendingStarts = new Map<string, () => Promise<void>>();
  activeStarts = new Set<string>();
  offlinePaused = new Set<string>();
  oneAtATime = (): boolean =>
    useAppStore.getState().settings.downloadMode === "oneAtATime";
  hasRunningDownload = (): boolean =>
    this.activeStarts.size > 0 ||
    Object.values(useAppStore.getState().downloads).some(
      (download) => download.state === "downloading",
    );

  holdSlot(key: string, task: () => Promise<void>): Promise<void> {
    return runtimeOps.holdSlot(this, key, task);
  }

  pump() {
    return runtimeOps.pump(this);
  }

  runExclusive(key: string, task: () => Promise<void>): Promise<void> | null {
    return runtimeOps.runExclusive(this, key, task);
  }

  startTask(
    key: string,
    magnet: string,
    fileIndex?: number,
  ): () => Promise<void> {
    return taskOps.startTask(this, key, magnet, fileIndex);
  }

  queueResume(downloadId: string) {
    return runtimeOps.queueResume(this, downloadId);
  }

  async enforceDownloadMode() {
    return await modeOps.enforceDownloadMode(this);
  }

  async ensureDaemonStarted() {
    return await runtimeOps.ensureDaemonStarted(this);
  }

  async stopDaemon() {
    return await modeOps.stopDaemon(this);
  }

  async startTorrentDownload(
    movie: Movie,
    torrent: MovieTorrent,
    opts?: { fileIndex?: number; fileName?: string; fileSize?: number },
  ) {
    return await startOps.startTorrentDownload(this, movie, torrent, opts);
  }

  async startTorrentFilesDownload(
    movie: Movie,
    torrent: MovieTorrent,
    files: { index: number; name?: string; size?: number }[],
  ) {
    return await startOps.startTorrentFilesDownload(
      this,
      movie,
      torrent,
      files,
    );
  }

  async startDownload(movie: Movie) {
    return await startOps.startDownload(this, movie);
  }

  async pauseDownload(downloadId: string) {
    return await controlOps.pauseDownload(this, downloadId);
  }

  async resumeDownload(downloadId: string) {
    return await controlOps.resumeDownload(this, downloadId);
  }

  async cancelDownload(downloadId: string) {
    return await controlOps.cancelDownload(this, downloadId);
  }

  async pauseForOffline() {
    return await networkOps.pauseForOffline(this);
  }

  async resumeAfterWifi() {
    return await networkOps.resumeAfterWifi(this);
  }

  async pauseAllDownloads() {
    return await bulkOps.pauseAllDownloads(this);
  }

  async resumeAllDownloads() {
    return await bulkOps.resumeAllDownloads(this);
  }

  async reconcileDownloads() {
    return await modeOps.reconcileDownloads(this);
  }
}

export const DownloadService = new DownloadManager();

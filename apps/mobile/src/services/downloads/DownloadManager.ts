import { useAppStore } from "@/features/shared/store/useAppStore";
import {
  cancelDownload,
  pauseDownload,
  pauseTorrent,
  resumeDownload,
  resumeDownloadOnDaemon,
} from "@/services/downloads/downloadControls";
import { syncDownloadNotifications } from "@/services/downloads/notifications";
import { ProgressPoller } from "@/services/downloads/ProgressPoller";
import { reconcileDownloads } from "@/services/downloads/reconcile";
import { getDownloadsStoragePath } from "@/services/StorageLocation";
import { magnetFromHash } from "@/services/torrents/magnet";
import type { Movie, MovieTorrent } from "@/types/movie";
import TorrentDaemon from "~/modules/torrent-daemon";

// A download is keyed by the movie (or show) plus the specific torrent, so the
// same title can have several concurrent downloads (episodes, qualities, …).
// Per-file downloads (several episodes picked from one season pack) also
// include the file index, giving each episode its own entry.
export const downloadKey = (
  movie: Movie,
  torrent: MovieTorrent,
  fileIndex?: number,
): string =>
  fileIndex != null
    ? `${movie.id}:${torrent.hash}:${fileIndex}`
    : `${movie.id}:${torrent.hash}`;

export class DownloadManager {
  private poller = new ProgressPoller(() => this.pump());
  private daemonStarted = false;
  // Pause all / resume all hold this until their daemon calls finish, so a
  // fast second tap cannot start the opposite action on top of them.
  private bulkAction: Promise<void> | null = null;
  // "One at a time": downloads waiting for their turn, in the order picked.
  private pendingStarts = new Map<string, () => Promise<void>>();
  // Keys whose start (daemon add or resume) is in flight. The row is still
  // "queued" in the store during that wait, so without this mark a second
  // start (for example a completion and a resume at the same moment) could run
  // beside it. A Set keeps every owner separate: a task only removes its own
  // key, so one start can never clear the lock held by another. Checked and
  // added with no await in between, so only one caller can hold the slot.
  private activeStarts = new Set<string>();

  private oneAtATime = (): boolean =>
    useAppStore.getState().settings.downloadMode === "oneAtATime";

  private hasRunningDownload = (): boolean =>
    this.activeStarts.size > 0 ||
    Object.values(useAppStore.getState().downloads).some(
      (download) => download.state === "downloading",
    );

  // Runs a task while holding its own key in activeStarts. The release runs
  // after the task settles and only removes that key.
  private holdSlot(key: string, task: () => Promise<void>): Promise<void> {
    this.activeStarts.add(key);
    return task().finally(() => {
      this.activeStarts.delete(key);
      this.pump();
    });
  }

  // Starts the next queued download when the running one ends or pauses.
  private pump() {
    if (!this.oneAtATime() || this.hasRunningDownload()) return;
    for (const [key, task] of this.pendingStarts) {
      this.pendingStarts.delete(key);
      const state = useAppStore.getState().downloads[key]?.state;
      if (state !== "queued") continue;
      // Take the slot before any await, so no other start can run beside it.
      void this.holdSlot(key, task).catch((error) => {
        console.error("Queued download failed:", error);
      });
      return;
    }
  }

  // Takes the single "One at a time" slot without an await in between, so no
  // two callers can both take it. Returns null when the slot is busy. The slot
  // is released and the queue moves on when the task settles.
  private runExclusive(
    key: string,
    task: () => Promise<void>,
  ): Promise<void> | null {
    if (this.oneAtATime()) {
      if (this.hasRunningDownload()) return null;
      return this.holdSlot(key, task);
    }
    return this.holdSlot(key, task);
  }

  // One task that adds one torrent (or one file of a torrent) to the daemon
  // and starts its poller. Used by every start path.
  private startTask(
    key: string,
    magnet: string,
    fileIndex?: number,
  ): () => Promise<void> {
    return async () => {
      // The row may have been paused, removed, or finished before its turn
      // came. Leave the daemon alone in that case.
      if (useAppStore.getState().downloads[key]?.state !== "queued") return;
      try {
        await this.ensureDaemonStarted();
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
        this.poller.start(key, infoHash, fileIndex);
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
  }

  // One queued resume task. It runs only if the row is still queued when its
  // turn comes, so a paused or removed row never reaches the daemon.
  private queueResume(downloadId: string) {
    this.pendingStarts.set(downloadId, async () => {
      const latest = useAppStore.getState().downloads[downloadId];
      if (latest?.state !== "queued") return;
      await resumeDownloadOnDaemon(latest, this.poller);
    });
  }

  // Applies the current download mode to the rows already saved:
  // - Switched to "All at once": every queued row starts right away.
  // - Switched to "One at a time": extras pause and wait their turn.
  async enforceDownloadMode() {
    if (!this.oneAtATime()) {
      if (this.pendingStarts.size === 0) return;
      const waiting = Array.from(this.pendingStarts.entries());
      this.pendingStarts.clear();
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
      this.pump();
      return;
    }
    for (const extra of running.slice(1)) {
      this.poller.clear(extra.id);
      useAppStore.getState().updateDownloadState(extra.id, {
        state: "paused",
        speed: 0,
      });
      await pauseTorrent(extra);
      useAppStore.getState().updateDownloadState(extra.id, {
        state: "queued",
        speed: 0,
      });
      this.queueResume(extra.id);
    }
    void syncDownloadNotifications();
    this.pump();
  }

  private async ensureDaemonStarted() {
    if (!this.daemonStarted) {
      const storagePath = getDownloadsStoragePath();
      await TorrentDaemon.startDaemon(storagePath);
      this.daemonStarted = true;
    }
  }

  async stopDaemon() {
    if (!this.daemonStarted) return;
    await TorrentDaemon.stopDaemon().catch(() => {});
    this.daemonStarted = false;
  }

  // opts.fileIndex pins the download to one file of a multi-file torrent (a
  // season pack), so only that file's pieces are fetched and progress is
  // measured against it.
  async startTorrentDownload(
    movie: Movie,
    torrent: MovieTorrent,
    opts?: { fileIndex?: number; fileName?: string; fileSize?: number },
  ) {
    const key = downloadKey(movie, torrent, opts?.fileIndex);
    const magnet = torrent.magnet ?? magnetFromHash(torrent.hash, movie.title);

    // Optimistic: the download row appears as queued before the daemon is
    // asked to start, so tapping Download gives feedback at once.
    useAppStore.getState().updateDownloadState(key, {
      id: key,
      movie: { ...movie, torrents: [torrent] },
      state: "queued",
      progress: 0,
      speed: 0,
      totalBytes: opts?.fileSize ?? torrent.size_bytes ?? undefined,
      torrentFileIndex: opts?.fileIndex,
      torrentFileName: opts?.fileName,
    });
    void syncDownloadNotifications();

    const start = this.startTask(key, magnet, opts?.fileIndex);

    // One at a time: take the single slot now, or wait as Queued.
    if (this.oneAtATime()) {
      const running = this.runExclusive(key, start);
      if (!running) {
        this.pendingStarts.set(key, start);
        return;
      }
      await running;
      return;
    }
    await start();
  }

  // Downloads several files of one torrent at once (e.g. a handful of episodes
  // selected from a season pack). The daemon pins the torrent to the selected
  // files; the store gets one download entry per file, each reporting its own
  // progress and speed.
  async startTorrentFilesDownload(
    movie: Movie,
    torrent: MovieTorrent,
    files: { index: number; name?: string; size?: number }[],
  ) {
    if (files.length === 0) return;

    const magnet = torrent.magnet ?? magnetFromHash(torrent.hash, movie.title);

    // Optimistic rows first; the daemon call follows.
    for (const file of files) {
      const key = downloadKey(movie, torrent, file.index);
      useAppStore.getState().updateDownloadState(key, {
        id: key,
        movie: { ...movie, torrents: [torrent] },
        state: "queued",
        progress: 0,
        speed: 0,
        totalBytes: file.size ?? torrent.size_bytes ?? undefined,
        torrentFileIndex: file.index,
        torrentFileName: file.name,
      });
    }
    void syncDownloadNotifications();

    // One at a time: every selected file joins the queue and runs alone, like
    // a single download. The first starts now when the slot is free.
    if (this.oneAtATime()) {
      for (const file of files) {
        const key = downloadKey(movie, torrent, file.index);
        this.pendingStarts.set(key, this.startTask(key, magnet, file.index));
      }
      this.pump();
      return;
    }

    try {
      await this.ensureDaemonStarted();
      const infoHash = await TorrentDaemon.addMagnetFiles(
        magnet,
        files.map((file) => file.index).join(","),
      );
      for (const file of files) {
        const key = downloadKey(movie, torrent, file.index);
        useAppStore.getState().updateDownloadState(key, {
          state: "downloading",
        });
        this.poller.start(key, infoHash, file.index);
      }
      void syncDownloadNotifications();
    } catch (e) {
      console.error("Failed to add magnet files:", e);
      for (const file of files) {
        useAppStore
          .getState()
          .removeDownload(downloadKey(movie, torrent, file.index));
      }
      void syncDownloadNotifications();
      throw e;
    }
  }

  async startDownload(movie: Movie) {
    const torrent =
      movie.torrents?.find((t) => t.quality === "1080p") || movie.torrents?.[0];
    if (!torrent) {
      throw new Error("No torrents found for this title");
    }
    return this.startTorrentDownload(movie, torrent);
  }

  async pauseDownload(downloadId: string) {
    this.pendingStarts.delete(downloadId);
    await pauseDownload(downloadId, this.poller);
    this.pump();
  }

  async resumeDownload(downloadId: string) {
    if (!this.oneAtATime()) {
      await resumeDownload(downloadId, this.poller);
      return;
    }
    // One at a time: take the single slot now, or wait in the queue.
    const task = async () => {
      await resumeDownload(downloadId, this.poller);
    };
    const running = this.runExclusive(downloadId, task);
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
    this.queueResume(downloadId);
  }

  async cancelDownload(downloadId: string) {
    this.pendingStarts.delete(downloadId);
    await cancelDownload(downloadId, this.poller);
    this.pump();
  }

  // Pause every download that is still moving; already-paused rows are left
  // alone. The store switches to paused at once; the daemon calls then run one
  // at a time, and the promise stays open until they finish so the button
  // stays busy and a second tap is ignored.
  async pauseAllDownloads() {
    if (this.bulkAction) return this.bulkAction;
    const active = Object.values(useAppStore.getState().downloads).filter(
      (download) =>
        download.state === "downloading" || download.state === "queued",
    );
    if (active.length === 0) return;
    for (const download of active) {
      this.pendingStarts.delete(download.id);
      this.poller.clear(download.id);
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
      if (this.bulkAction === run) this.bulkAction = null;
    });
    this.bulkAction = run;
    return run;
  }

  // Resume every paused download. The store switches to downloading at once;
  // the daemon calls run one at a time, and the promise stays open until they
  // finish so the button stays busy and a second tap is ignored. A failed row
  // is put back to paused by resumeDownloadOnDaemon.
  async resumeAllDownloads() {
    if (this.bulkAction) return this.bulkAction;
    const paused = Object.values(useAppStore.getState().downloads).filter(
      (download) => download.state === "paused",
    );
    if (paused.length === 0) return;
    if (this.oneAtATime()) {
      // One at a time: queue every paused row; the pump starts them in order.
      for (const download of paused) {
        useAppStore.getState().updateDownloadState(download.id, {
          state: "queued",
          speed: 0,
        });
        this.queueResume(download.id);
      }
      void syncDownloadNotifications();
      this.pump();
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
        await resumeDownloadOnDaemon(download, this.poller);
      }
    })().finally(() => {
      if (this.bulkAction === run) this.bulkAction = null;
    });
    this.bulkAction = run;
    return run;
  }

  async reconcileDownloads() {
    await reconcileDownloads({
      ensureDaemonStarted: () => this.ensureDaemonStarted(),
      poller: this.poller,
      oneAtATime: this.oneAtATime,
    });
    // Queued rows restored from disk wait for their turn. Give each a resume
    // task, so the pump starts them one after another after a restart.
    if (this.oneAtATime()) {
      for (const download of Object.values(useAppStore.getState().downloads)) {
        if (download.state !== "queued") continue;
        if (this.pendingStarts.has(download.id)) continue;
        this.queueResume(download.id);
      }
    }
    // A saved mode of one at a time must also hold after a restart or a
    // foreground return that found several downloads running.
    await this.enforceDownloadMode();
    this.pump();
  }
}

export const DownloadService = new DownloadManager();

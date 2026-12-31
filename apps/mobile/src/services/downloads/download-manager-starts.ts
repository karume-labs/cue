import { useAppStore } from "@/features/shared/store/use-app-store";
import { downloadKey } from "@/services/downloads/download-key";
import type { DownloadManager } from "@/services/downloads/download-manager-types";
import { syncDownloadNotifications } from "@/services/downloads/notifications";
import { magnetFromHash } from "@/services/torrents/magnet";
import type { Movie, MovieTorrent } from "@/types/movie";
import TorrentDaemon from "~/modules/torrent-daemon";

export const startTorrentDownload = async (
  manager: DownloadManager,
  movie: Movie,
  torrent: MovieTorrent,
  opts?: { fileIndex?: number; fileName?: string; fileSize?: number },
) => {
  const key = downloadKey(movie, torrent, opts?.fileIndex);
  const magnet = torrent.magnet ?? magnetFromHash(torrent.hash, movie.title);
  manager.offlinePaused.delete(key);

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

  const start = manager.startTask(key, magnet, opts?.fileIndex);

  // One at a time: take the single slot now, or wait as Queued.
  if (manager.oneAtATime()) {
    const running = manager.runExclusive(key, start);
    if (!running) {
      manager.pendingStarts.set(key, start);
      return;
    }
    await running;
    return;
  }
  await start();
};

export const startTorrentFilesDownload = async (
  manager: DownloadManager,
  movie: Movie,
  torrent: MovieTorrent,
  files: { index: number; name?: string; size?: number }[],
) => {
  if (files.length === 0) return;

  const magnet = torrent.magnet ?? magnetFromHash(torrent.hash, movie.title);

  // Optimistic rows first; the daemon call follows.
  for (const file of files) {
    const key = downloadKey(movie, torrent, file.index);
    manager.offlinePaused.delete(key);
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
  if (manager.oneAtATime()) {
    for (const file of files) {
      const key = downloadKey(movie, torrent, file.index);
      manager.pendingStarts.set(
        key,
        manager.startTask(key, magnet, file.index),
      );
    }
    manager.pump();
    return;
  }

  try {
    await manager.ensureDaemonStarted();
    const infoHash = await TorrentDaemon.addMagnetFiles(
      magnet,
      files.map((file) => file.index).join(","),
    );
    for (const file of files) {
      const key = downloadKey(movie, torrent, file.index);
      useAppStore.getState().updateDownloadState(key, {
        state: "downloading",
      });
      manager.poller.start(key, infoHash, file.index);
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
};

export const startDownload = async (manager: DownloadManager, movie: Movie) => {
  const torrent =
    movie.torrents?.find((t) => t.quality === "1080p") || movie.torrents?.[0];
  if (!torrent) {
    throw new Error("No torrents found for this title");
  }
  return manager.startTorrentDownload(movie, torrent);
};

import type { ProgressPoller } from "@/services/downloads/progress-poller";
import type { Movie, MovieTorrent } from "@/types/movie";

export interface DownloadManager {
  poller: ProgressPoller;
  daemonStarted: boolean;
  bulkAction: Promise<void> | null;
  pendingStarts: Map<string, () => Promise<void>>;
  activeStarts: Set<string>;
  offlinePaused: Set<string>;
  oneAtATime: () => boolean;
  hasRunningDownload: () => boolean;
  holdSlot(key: string, task: () => Promise<void>): Promise<void>;
  pump(): void;
  runExclusive(key: string, task: () => Promise<void>): Promise<void> | null;
  startTask(
    key: string,
    magnet: string,
    fileIndex?: number,
  ): () => Promise<void>;
  queueResume(downloadId: string): void;
  enforceDownloadMode(): Promise<void>;
  ensureDaemonStarted(): Promise<void>;
  pauseForOffline(): Promise<void>;
  resumeAfterWifi(): Promise<void>;
  startTorrentDownload(
    movie: Movie,
    torrent: MovieTorrent,
    opts?: { fileIndex?: number; fileName?: string; fileSize?: number },
  ): Promise<void>;
}

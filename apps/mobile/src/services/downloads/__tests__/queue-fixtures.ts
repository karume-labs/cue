import { mock } from "bun:test";
import { makeMovie, makeTorrent } from "@/lib/test-fixtures";
import type { MovieTorrent } from "@/types/movie";
export interface Row {
  id: string;
  state: "queued" | "downloading" | "paused" | "complete";
  progress?: number;
  speed?: number;
  [key: string]: unknown;
}
export let downloads: Record<string, Row> = {};
export const updateDownloadState = (
  id: string,
  patch: Partial<Row> & Record<string, unknown>,
) => {
  const current = downloads[id];
  downloads[id] = {
    ...(current ?? { id, state: "queued" }),
    ...patch,
    id,
  };
};
export const removeDownload = (id: string) => {
  delete downloads[id];
};
mock.module("@/features/shared/store/use-app-store", () => ({
  useAppStore: {
    getState: () => ({
      settings: { downloadMode: queueState.mode },
      downloads,
      updateDownloadState,
      removeDownload,
    }),
  },
}));
interface FakePollerHandle {
  started: string[];
  triggerIdle: () => void;
}
export const queueState: {
  mode: "batch" | "oneAtATime";
  holdResume: boolean;
  releaseHeldResume: (() => void) | null;
  poller: FakePollerHandle | null;
} = {
  mode: "oneAtATime",
  holdResume: false,
  releaseHeldResume: null,
  poller: null,
};
class FakePoller {
  started: string[] = [];
  private onIdle?: () => void;
  constructor(onIdle?: () => void) {
    this.onIdle = onIdle;
    queueState.poller = {
      started: this.started,
      triggerIdle: () => this.onIdle?.(),
    };
  }
  start(id: string) {
    this.started.push(id);
  }
  clear() {}
}
mock.module("@/services/downloads/progress-poller", () => ({
  ProgressPoller: FakePoller,
}));
export const controls = {
  pauseDownload: async (id: string) => {
    updateDownloadState(id, { state: "paused", speed: 0 });
  },
  pauseTorrent: async () => {},
  cancelDownload: async (id: string) => {
    removeDownload(id);
  },
  resumeDownload: async (id: string) => {
    if (queueState.holdResume) {
      queueState.holdResume = false;
      await new Promise<void>((resolve) => {
        queueState.releaseHeldResume = resolve;
      });
    }
    updateDownloadState(id, { state: "downloading", speed: 0 });
  },
  resumeDownloadOnDaemon: async (download: Row) => {
    updateDownloadState(download.id, { state: "downloading", speed: 0 });
    return true;
  },
};
mock.module("@/services/downloads/download-controls", () => controls);
mock.module("@/services/downloads/notifications", () => ({
  syncDownloadNotifications: async () => {},
}));
mock.module("@/services/downloads/reconcile", () => ({
  reconcileDownloads: async () => {},
}));
mock.module("@/services/storage-location", () => ({
  getDownloadsStoragePath: () => "/tmp/cue-test",
}));
mock.module("@/services/torrents/magnet", () => ({
  magnetFromHash: (hash: string) => `magnet:?xt=${hash}`,
}));
export const addedFiles: number[] = [];
mock.module("~/modules/torrent-daemon", () => ({
  default: {
    startDaemon: async () => {},
    stopDaemon: async () => {},
    addMagnet: async () => "hash",
    addMagnetFile: async (_magnet: string, index: number) => {
      addedFiles.push(index);
      return "hash";
    },
    addMagnetFiles: async () => "hash",
    deleteTorrent: async () => {},
    setFileEnabled: async () => 0,
  },
}));
export const { DownloadManager, downloadKey } = await import(
  "@/services/downloads/download-manager"
);
export const movie = makeMovie({
  id: "movie:1",
  title: "Test Movie",
  mediaType: "movie",
  tmdbId: 1,
  torrents: [],
});
export const torrentFor = (hash: string): MovieTorrent =>
  makeTorrent({
    hash,
    magnet: `magnet:?xt=${hash}`,
    quality: "1080p",
    size_bytes: 1000,
    kind: "movie",
  });
export const settle = async () => {
  await new Promise((resolve) => setTimeout(resolve, 0));
};
export const resetQueueFixture = (): void => {
  queueState.mode = "oneAtATime";
  downloads = {};
  queueState.holdResume = false;
  queueState.releaseHeldResume = null;
  addedFiles.length = 0;
  queueState.poller = null;
};

import { beforeEach, describe, expect, mock, test } from "bun:test";
import type { Movie, MovieTorrent } from "@/types/movie";

// The queue is tested against small in-memory fakes, so no native daemon or
// store is loaded. Every mock is set before DownloadManager is imported.

interface Row {
  id: string;
  state: "queued" | "downloading" | "paused" | "complete";
  progress?: number;
  speed?: number;
  [key: string]: unknown;
}

let mode: "batch" | "oneAtATime" = "oneAtATime";
let downloads: Record<string, Row> = {};

const updateDownloadState = (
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

const removeDownload = (id: string) => {
  delete downloads[id];
};

mock.module("@/features/shared/store/useAppStore", () => ({
  useAppStore: {
    getState: () => ({
      settings: { downloadMode: mode },
      downloads,
      updateDownloadState,
      removeDownload,
    }),
  },
}));

let poller: {
  started: string[];
  triggerIdle: () => void;
} | null = null;

class FakePoller {
  started: string[] = [];
  private onIdle?: () => void;
  constructor(onIdle?: () => void) {
    this.onIdle = onIdle;
    poller = {
      started: this.started,
      triggerIdle: () => this.onIdle?.(),
    };
  }
  start(id: string) {
    this.started.push(id);
  }
  clear() {}
}

mock.module("@/services/downloads/ProgressPoller", () => ({
  ProgressPoller: FakePoller,
}));

// A held resume lets a test pause a resume in flight while a completion
// pump runs at the same moment.
let holdResume = false;
let releaseHeldResume: (() => void) | null = null;

const controls = {
  pauseDownload: async (id: string) => {
    updateDownloadState(id, { state: "paused", speed: 0 });
  },
  pauseTorrent: async () => {},
  cancelDownload: async (id: string) => {
    removeDownload(id);
  },
  resumeDownload: async (id: string) => {
    if (holdResume) {
      holdResume = false;
      await new Promise<void>((resolve) => {
        releaseHeldResume = resolve;
      });
    }
    updateDownloadState(id, { state: "downloading", speed: 0 });
  },
  resumeDownloadOnDaemon: async (download: Row) => {
    updateDownloadState(download.id, { state: "downloading", speed: 0 });
    return true;
  },
};

mock.module("@/services/downloads/downloadControls", () => controls);
mock.module("@/services/downloads/notifications", () => ({
  syncDownloadNotifications: async () => {},
}));
mock.module("@/services/downloads/reconcile", () => ({
  reconcileDownloads: async () => {},
}));
mock.module("@/services/StorageLocation", () => ({
  getDownloadsStoragePath: () => "/tmp/cue-test",
}));
mock.module("@/services/torrents/magnet", () => ({
  magnetFromHash: (hash: string) => `magnet:?xt=${hash}`,
}));

const addedFiles: number[] = [];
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

const { DownloadManager, downloadKey } = await import("../DownloadManager");

const movie = {
  id: "movie:1",
  title: "Test Movie",
  mediaType: "movie",
  tmdbId: 1,
  torrents: [],
} as unknown as Movie;

const torrentFor = (hash: string): MovieTorrent =>
  ({
    hash,
    magnet: `magnet:?xt=${hash}`,
    quality: "1080p",
    size_bytes: 1000,
    kind: "movie",
  }) as unknown as MovieTorrent;

const settle = async () => {
  await new Promise((resolve) => setTimeout(resolve, 0));
};

describe("one-at-a-time queue lock", () => {
  beforeEach(() => {
    mode = "oneAtATime";
    downloads = {};
    holdResume = false;
    releaseHeldResume = null;
    addedFiles.length = 0;
    poller = null;
  });

  test("a completion and a resume at the same moment start only one download", async () => {
    const manager = new DownloadManager();
    const torrentA = torrentFor("aaa");
    const torrentB = torrentFor("bbb");
    const keyA = downloadKey(movie, torrentA);
    const keyB = downloadKey(movie, torrentB);

    await manager.startTorrentDownload(movie, torrentA);
    await manager.startTorrentDownload(movie, torrentB);
    expect(downloads[keyA]?.state).toBe("downloading");
    expect(downloads[keyB]?.state).toBe("queued");

    // C is paused and about to resume while A completes.
    updateDownloadState("paused-row", { state: "paused" });
    updateDownloadState(keyA, { state: "complete" });

    holdResume = true;
    const resume = manager.resumeDownload("paused-row");
    // The completion pump runs while the resume still holds the slot.
    poller?.triggerIdle();
    await settle();

    // The resume still holds the slot, and the completion pump did not start B
    // beside it.
    expect(poller?.started).toEqual([keyA]);
    expect(downloads[keyB]?.state).toBe("queued");

    releaseHeldResume?.();
    await resume;
    await settle();
    expect(downloads["paused-row"]?.state).toBe("downloading");
    expect(downloads[keyB]?.state).toBe("queued");
    expect(poller?.started).toEqual([keyA]);

    // When the resumed row finishes, the queued row takes its turn.
    updateDownloadState("paused-row", { state: "complete" });
    poller?.triggerIdle();
    await settle();
    expect(downloads[keyB]?.state).toBe("downloading");
    expect(poller?.started).toEqual([keyA, keyB]);
  });

  test("multi-file downloads wait in the queue and a paused one is skipped", async () => {
    const manager = new DownloadManager();
    const torrent = torrentFor("pack");
    const files = [
      { index: 1, name: "S01E01.mkv" },
      { index: 2, name: "S01E02.mkv" },
      { index: 3, name: "S01E03.mkv" },
    ];
    const key1 = downloadKey(movie, torrent, 1);
    const key2 = downloadKey(movie, torrent, 2);
    const key3 = downloadKey(movie, torrent, 3);

    await manager.startTorrentFilesDownload(movie, torrent, files);
    await settle();

    // Only the first file reaches the daemon and starts a poller.
    expect(addedFiles).toEqual([1]);
    expect(downloads[key1]?.state).toBe("downloading");
    expect(downloads[key2]?.state).toBe("queued");
    expect(downloads[key3]?.state).toBe("queued");
    expect(poller?.started).toEqual([key1]);

    // File 2 is paused before its turn: it must not reach the daemon.
    updateDownloadState(key2, { state: "paused" });
    updateDownloadState(key1, { state: "complete" });
    poller?.triggerIdle();
    await settle();

    expect(addedFiles).toEqual([1, 3]);
    expect(downloads[key3]?.state).toBe("downloading");
    expect(downloads[key2]?.state).toBe("paused");
    expect(poller?.started).toEqual([key1, key3]);
  });
});

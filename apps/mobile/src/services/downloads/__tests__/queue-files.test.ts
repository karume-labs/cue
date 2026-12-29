import { beforeEach, describe, expect, test } from "bun:test";
import {
  addedFiles,
  DownloadManager,
  downloadKey,
  downloads,
  movie,
  queueState,
  resetQueueFixture,
  settle,
  torrentFor,
  updateDownloadState,
} from "@/services/downloads/__tests__/queue-fixtures";

describe("one-at-a-time queue files", () => {
  beforeEach(() => {
    resetQueueFixture();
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
    expect(queueState.poller?.started).toEqual([key1]);

    // File 2 is paused before its turn: it must not reach the daemon.
    updateDownloadState(key2, { state: "paused" });
    updateDownloadState(key1, { state: "complete" });
    queueState.poller?.triggerIdle();
    await settle();

    expect(addedFiles).toEqual([1, 3]);
    expect(downloads[key3]?.state).toBe("downloading");
    expect(downloads[key2]?.state).toBe("paused");
    expect(queueState.poller?.started).toEqual([key1, key3]);
  });
});

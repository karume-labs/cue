import { beforeEach, describe, expect, test } from "bun:test";
import {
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

describe("one-at-a-time queue lock", () => {
  beforeEach(() => {
    resetQueueFixture();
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

    queueState.holdResume = true;
    const resume = manager.resumeDownload("paused-row");
    // The completion pump runs while the resume still holds the slot.
    queueState.poller?.triggerIdle();
    await settle();

    // The resume still holds the slot, and the completion pump did not start B
    // beside it.
    expect(queueState.poller?.started).toEqual([keyA]);
    expect(downloads[keyB]?.state).toBe("queued");

    queueState.releaseHeldResume?.();
    await resume;
    await settle();
    expect(downloads["paused-row"]?.state).toBe("downloading");
    expect(downloads[keyB]?.state).toBe("queued");
    expect(queueState.poller?.started).toEqual([keyA]);

    // When the resumed row finishes, the queued row takes its turn.
    updateDownloadState("paused-row", { state: "complete" });
    queueState.poller?.triggerIdle();
    await settle();
    expect(downloads[keyB]?.state).toBe("downloading");
    expect(queueState.poller?.started).toEqual([keyA, keyB]);
  });
});

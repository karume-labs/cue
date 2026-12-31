import { beforeEach, describe, expect, test } from "bun:test";
import {
  DownloadManager,
  downloads,
  queueState,
  resetQueueFixture,
  settle,
} from "@/services/downloads/__tests__/queue-fixtures";

describe("network pause and resume", () => {
  beforeEach(() => {
    resetQueueFixture();
  });

  test("going offline pauses only running downloads", async () => {
    const manager = new DownloadManager();
    downloads.running = { id: "running", state: "downloading", speed: 50 };
    downloads.waiting = { id: "waiting", state: "queued" };
    downloads.chosenPause = { id: "chosenPause", state: "paused" };

    await manager.pauseForOffline();

    expect(downloads.running?.state).toBe("paused");
    expect(downloads.running?.speed).toBe(0);
    expect(downloads.waiting?.state).toBe("queued");
    expect(downloads.chosenPause?.state).toBe("paused");
  });

  test("WiFi return resumes only the downloads paused by the drop", async () => {
    const manager = new DownloadManager();
    downloads.running = { id: "running", state: "downloading", speed: 50 };
    downloads.chosenPause = { id: "chosenPause", state: "paused" };
    queueState.mode = "batch";

    await manager.pauseForOffline();
    await manager.resumeAfterWifi();

    expect(downloads.running?.state).toBe("downloading");
    expect(downloads.chosenPause?.state).toBe("paused");
  });

  test("one-at-a-time mode resumes only one at a time", async () => {
    const manager = new DownloadManager();
    downloads.first = { id: "first", state: "downloading", speed: 50 };
    downloads.second = { id: "second", state: "downloading", speed: 50 };

    await manager.pauseForOffline();
    await manager.resumeAfterWifi();
    await settle();

    expect(downloads.first?.state).toBe("downloading");
    expect(downloads.second?.state).toBe("queued");
  });
});

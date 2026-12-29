import { describe, expect, test } from "bun:test";
import {
  afterOptOut,
  afterVerified,
  canStartDownload,
  destinationForNotice,
  isBlocking,
  reconcileStatus,
} from "@/features/advanced-search/state-machine";

describe("reconcileStatus", () => {
  test("READY with no model is repaired to a failure", () => {
    const result = reconcileStatus("READY", {
      modelPresent: false,
      partialBytes: 0,
    });
    expect(result.status).toBe("DOWNLOAD_FAILED");
  });

  test("READY with the model stays READY", () => {
    expect(
      reconcileStatus("READY", { modelPresent: true, partialBytes: 0 }).status,
    ).toBe("READY");
  });

  test("a partial download keeps its state and resumes", () => {
    const result = reconcileStatus("DOWNLOADING", {
      modelPresent: false,
      partialBytes: 1024,
    });
    expect(result.status).toBe("DOWNLOADING");
    expect(result.reason).toContain("resume");
  });

  test("files left behind by a turned-off feature are reported", () => {
    const result = reconcileStatus("DISABLED", {
      modelPresent: true,
      partialBytes: 0,
    });
    expect(result.status).toBe("DISABLED");
    expect(result.reason).toContain("deleted");
  });
});

describe("transitions", () => {
  test("a download may start from the same states only", () => {
    expect(canStartDownload("NOT_ASKED")).toBe(true);
    expect(canStartDownload("OPTED_OUT")).toBe(true);
    expect(canStartDownload("DOWNLOAD_FAILED")).toBe(true);
    expect(canStartDownload("DISABLED")).toBe(true);
    expect(canStartDownload("DOWNLOADING")).toBe(false);
    expect(canStartDownload("READY")).toBe(false);
  });

  test("a verified file is READY, an opt out is OPTED_OUT", () => {
    expect(afterVerified()).toBe("READY");
    expect(afterOptOut()).toBe("OPTED_OUT");
  });

  test("only a download blocks the onboarding screen", () => {
    expect(isBlocking("DOWNLOADING")).toBe(true);
    expect(isBlocking("DOWNLOAD_FAILED")).toBe(false);
    expect(isBlocking("READY")).toBe(false);
  });
});

describe("notification destination", () => {
  test("a progress tap while downloading opens the download screen", () => {
    expect(destinationForNotice("progress", "DOWNLOADING")).toBe(
      "/advanced-search",
    );
  });

  test("a stale progress tap after the download opened the continue screen", () => {
    expect(destinationForNotice("progress", "READY")).toBe(
      "/advanced-search?done=1",
    );
  });

  test("a failure opens the retry screen", () => {
    expect(destinationForNotice("failed", "DOWNLOAD_FAILED")).toBe(
      "/advanced-search?retry=1",
    );
  });
});

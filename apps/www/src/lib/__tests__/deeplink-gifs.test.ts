import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  DEEPLINK_GIFS,
  DEEPLINK_MIN_OPEN_MS,
  deeplinkProgress,
} from "@/lib/deeplink-gifs";

describe("deep-link loader gifs", () => {
  test("lists 10 different gifs and every file is in public/deeplink", () => {
    expect(DEEPLINK_GIFS).toHaveLength(10);
    expect(new Set(DEEPLINK_GIFS).size).toBe(DEEPLINK_GIFS.length);
    for (const name of DEEPLINK_GIFS) {
      expect(name.endsWith(".gif")).toBe(true);
      expect(existsSync(join(process.cwd(), "public", "deeplink", name))).toBe(
        true,
      );
    }
  });

  test("the loader stays up for at least 5 seconds", () => {
    expect(DEEPLINK_MIN_OPEN_MS).toBeGreaterThanOrEqual(5000);
  });

  test("the progress bar fills to 100 percent over 5 seconds and stops", () => {
    expect(deeplinkProgress(0)).toBe(0);
    expect(deeplinkProgress(2500)).toBe(50);
    expect(deeplinkProgress(5000)).toBe(100);
    expect(deeplinkProgress(9000)).toBe(100);
    expect(deeplinkProgress(-100)).toBe(0);
  });
});

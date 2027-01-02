import { beforeEach, describe, expect, mock, test } from "bun:test";
import { SHOW_ALL_MOMENTS_HREF } from "@/features/reels/reel-filters";

const replaced: string[] = [];

mock.module("@/lib/navigation", () => ({
  router: {
    replace: (href: string) => replaced.push(href),
  },
}));

const { showAllMoments } = await import("@/features/reels/reel-show-all");

describe("reel Show all moments action", () => {
  beforeEach(() => {
    replaced.length = 0;
  });

  test("stops the reel and opens the reel with every filter cleared", () => {
    let stopped = 0;

    showAllMoments(true, () => {
      stopped += 1;
    });

    expect(stopped).toBe(1);
    expect(replaced).toEqual([SHOW_ALL_MOMENTS_HREF]);
    const url = new URL(replaced[0], "https://cue.local");
    expect(url.pathname).toBe("/reel");
    for (const value of url.searchParams.values()) {
      expect(value).toBe("");
    }
  });

  test("stops the reel and opens Home when there are no moments", () => {
    let stopped = 0;

    showAllMoments(false, () => {
      stopped += 1;
    });

    expect(stopped).toBe(1);
    expect(replaced).toEqual(["/(tabs)/discover"]);
  });
});

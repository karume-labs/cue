import { beforeEach, describe, expect, test } from "bun:test";
import { announceReelEnd } from "@/features/reels/reel-end-notice";
import { useToastStore } from "@/features/shared/store/toast-store";

const toasts = () => useToastStore.getState().toasts;

beforeEach(() => {
  useToastStore.getState().hide();
});

describe("announceReelEnd", () => {
  test("reaching the last page gives one haptic and the end-of-reel toast", () => {
    let haptics = 0;
    announceReelEnd(3, 2, () => {
      haptics += 1;
    });
    expect(haptics).toBe(1);
    expect(toasts()).toEqual([
      expect.objectContaining({
        message: "You reached the end of the reel.",
        kind: "info",
      }),
    ]);
  });

  test("a page before the last gives no haptic and no toast", () => {
    let haptics = 0;
    announceReelEnd(3, 1, () => {
      haptics += 1;
    });
    expect(haptics).toBe(0);
    expect(toasts()).toEqual([]);
  });

  test("a one-page reel does not announce an end", () => {
    let haptics = 0;
    announceReelEnd(1, 0, () => {
      haptics += 1;
    });
    expect(haptics).toBe(0);
    expect(toasts()).toEqual([]);
  });
});

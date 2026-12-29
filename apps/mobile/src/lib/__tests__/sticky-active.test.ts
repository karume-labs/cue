import { describe, expect, test } from "bun:test";
import { stickyRevealOffset, stickyShift } from "@/lib/sticky-active";

describe("stickyShift", () => {
  const item = { start: 300, size: 50 };

  test("stays put while the active item is inside the viewport", () => {
    expect(stickyShift(item, 0, 500)).toBe(0);
    expect(stickyShift(item, 100, 500)).toBe(0);
    expect(stickyShift(item, 250, 500)).toBe(0);
  });

  test("sticks to the near edge after the list scrolls past it", () => {
    expect(stickyShift(item, 400, 500)).toBe(100);
    expect(stickyShift(item, 900, 500)).toBe(600);
  });

  test("waits at the far edge while it is still outside the fold", () => {
    // The item is past the bottom edge of the viewport, so it moves back up
    // to sit on the bottom edge, like bottom: 0 in a sticky sidebar.
    expect(stickyShift(item, 0, 250)).toBe(-100);
    expect(stickyShift({ start: 800, size: 60 }, 0, 300)).toBe(-560);
  });

  test("follows the item from the far edge to the near edge across a scroll", () => {
    const horizontal = { start: 500, size: 60 };
    // 0..300 viewport: waits on the right edge.
    expect(stickyShift(horizontal, 0, 300)).toBe(-260);
    expect(stickyShift(horizontal, 260, 300)).toBe(0);
    // The item is in view around its normal place.
    expect(stickyShift(horizontal, 400, 300)).toBe(0);
    // Past it: sticks to the left edge.
    expect(stickyShift(horizontal, 700, 300)).toBe(200);
  });

  test("keeps the inset clear of the viewport edges", () => {
    expect(stickyShift(item, 400, 500, 16)).toBe(116);
    expect(stickyShift(item, 0, 250, 16)).toBe(-116);
  });

  test("does nothing before the viewport has a size", () => {
    expect(stickyShift(item, 0, 0)).toBe(0);
    expect(stickyShift(item, 100, 0, 16)).toBe(0);
    expect(stickyShift(item, 0, 10, 16)).toBe(0);
  });
});

describe("stickyRevealOffset", () => {
  test("centers the active item in the viewport", () => {
    expect(stickyRevealOffset({ start: 500, size: 60 }, 300)).toBe(380);
    expect(stickyRevealOffset({ start: 300, size: 50 }, 500)).toBe(75);
  });

  test("never scrolls before the start of the list", () => {
    expect(stickyRevealOffset({ start: 0, size: 50 }, 320)).toBe(0);
    expect(stickyRevealOffset({ start: 20, size: 40 }, 500)).toBe(0);
  });
});

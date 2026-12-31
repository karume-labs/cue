import { describe, expect, test } from "bun:test";
import {
  CELL_WIDTH,
  cellCountFor,
  cellMarkLayout,
  cellTimeAt,
  offsetForTime,
  STEP_SECONDS,
  shouldOpenPrecise,
  stepTime,
  timeForOffset,
} from "@/features/player/lib/precise-seek-math";

describe("precise seek pull snap", () => {
  test("opens past 40 percent of the strip height", () => {
    expect(shouldOpenPrecise(40, 0, 100)).toBe(true);
    expect(shouldOpenPrecise(39, 0, 100)).toBe(false);
  });

  test("opens on a fast upward flick even when short", () => {
    expect(shouldOpenPrecise(10, -400, 100)).toBe(true);
    expect(shouldOpenPrecise(10, 400, 100)).toBe(false);
  });

  test("never opens without a strip", () => {
    expect(shouldOpenPrecise(200, -800, 0)).toBe(false);
  });
});

describe("precise seek filmstrip time mapping", () => {
  test("time and scroll offset round trip across the video", () => {
    const duration = 120;
    expect(offsetForTime(0, duration)).toBe(0);
    expect(offsetForTime(20, duration)).toBe((20 / STEP_SECONDS) * CELL_WIDTH);
    expect(timeForOffset((20 / STEP_SECONDS) * CELL_WIDTH, duration)).toBe(20);
  });

  test("clamps at the start and end of the video", () => {
    expect(timeForOffset(-200, 60)).toBe(0);
    expect(timeForOffset(999999, 60)).toBe(60);
    expect(offsetForTime(-5, 60)).toBe(0);
    expect(offsetForTime(999, 60)).toBe(offsetForTime(60, 60));
    expect(stepTime(0, -1, 60)).toBe(0);
    expect(stepTime(60, 1, 60)).toBe(60);
  });

  test("last cell reaches the end time", () => {
    const duration = 9;
    const last = cellCountFor(duration) - 1;
    expect(cellTimeAt(last, duration)).toBeGreaterThanOrEqual(duration);
    expect(offsetForTime(duration, duration)).toBeLessThanOrEqual(
      last * CELL_WIDTH,
    );
  });
});

describe("precise seek moment marks", () => {
  const marks = [
    { start: 2, end: 5 },
    { start: 7, end: 8 },
  ];

  test("draws a pin and a range segment on the start cell", () => {
    const layout = cellMarkLayout(marks, 1, 20);
    expect(layout.pins.length).toBe(1);
    expect(layout.segments.length).toBe(1);
    expect(layout.pins[0].left).toBe(CELL_WIDTH / 2);
  });

  test("continues the range highlight on later cells", () => {
    const layout = cellMarkLayout(marks, 2, 20);
    expect(layout.pins.length).toBe(0);
    expect(layout.segments.length).toBe(1);
    expect(layout.segments[0].width).toBeGreaterThan(0);
  });

  test("no marks means no pin or highlight", () => {
    expect(cellMarkLayout([], 1, 20)).toEqual({ segments: [], pins: [] });
  });
});

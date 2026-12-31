import { describe, expect, test } from "bun:test";
import {
  brightnessGainForPercent,
  clampBoostPercent,
  MAX_BOOST_PERCENT,
  volumeGainForPercent,
} from "@/features/player/lib/player-boost-values";

describe("player boost levels", () => {
  test("levels stay inside 0-200%", () => {
    expect(clampBoostPercent(-5)).toBe(0);
    expect(clampBoostPercent(150)).toBe(150);
    expect(clampBoostPercent(250)).toBe(MAX_BOOST_PERCENT);
  });

  test("volume gain starts above 100% and reaches 2x at 200%", () => {
    expect(volumeGainForPercent(50)).toBe(1);
    expect(volumeGainForPercent(100)).toBe(1);
    expect(volumeGainForPercent(150)).toBe(1.5);
    expect(volumeGainForPercent(200)).toBe(2);
  });

  test("brightness gain is 1 up to 100% and grows smoothly after it", () => {
    expect(brightnessGainForPercent(100)).toBe(1);
    expect(brightnessGainForPercent(150)).toBe(1.5);
    expect(brightnessGainForPercent(200)).toBe(2);
  });
});

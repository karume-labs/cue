import { describe, expect, test } from "bun:test";
import { quickScrollIndexAt, quickScrollThumbTop } from "@/lib/quick-scroll";

describe("quickScrollIndexAt", () => {
  const railHeight = 500;
  const thumbHeight = 60;
  const pad = 16;
  const count = 21;

  test("maps the ends of the track to the first and last index", () => {
    expect(quickScrollIndexAt(0, railHeight, thumbHeight, count, pad)).toBe(0);
    expect(
      quickScrollIndexAt(railHeight, railHeight, thumbHeight, count, pad),
    ).toBe(count - 1);
  });

  test("maps the thumb center to the middle index", () => {
    const middle =
      pad + thumbHeight / 2 + (railHeight - pad * 2 - thumbHeight) / 2;
    expect(
      quickScrollIndexAt(middle, railHeight, thumbHeight, count, pad),
    ).toBe(10);
  });

  test("clamps a finger above or below the rail", () => {
    expect(quickScrollIndexAt(-50, railHeight, thumbHeight, count, pad)).toBe(
      0,
    );
    expect(quickScrollIndexAt(900, railHeight, thumbHeight, count, pad)).toBe(
      count - 1,
    );
  });

  test("returns 0 for a list of one item or a rail too short for the thumb", () => {
    expect(quickScrollIndexAt(200, railHeight, thumbHeight, 1, pad)).toBe(0);
    expect(quickScrollIndexAt(10, 40, thumbHeight, count, pad)).toBe(0);
  });
});

describe("quickScrollThumbTop", () => {
  test("keeps the thumb between the top and bottom pads", () => {
    const railHeight = 500;
    const thumbHeight = 60;
    const pad = 16;
    expect(quickScrollThumbTop(0, 21, railHeight, thumbHeight, pad)).toBe(pad);
    expect(quickScrollThumbTop(20, 21, railHeight, thumbHeight, pad)).toBe(
      railHeight - pad - thumbHeight,
    );
  });

  test("matches the index that quickScrollIndexAt reads at the thumb center", () => {
    const railHeight = 500;
    const thumbHeight = 60;
    const pad = 16;
    for (const index of [0, 1, 7, 10, 19, 20]) {
      const top = quickScrollThumbTop(index, 21, railHeight, thumbHeight, pad);
      expect(
        quickScrollIndexAt(
          top + thumbHeight / 2,
          railHeight,
          thumbHeight,
          21,
          pad,
        ),
      ).toBe(index);
    }
  });
});

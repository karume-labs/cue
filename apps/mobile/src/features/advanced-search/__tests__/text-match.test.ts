import { describe, expect, test } from "bun:test";
import {
  matchesText,
  oneEditApart,
} from "@/features/advanced-search/text-match";

describe("matchesText", () => {
  test("a whole word matches", () => {
    expect(matchesText("President.Curtis.2026.1080p", "curtis")).toBe(true);
  });

  test("a prefix matches", () => {
    expect(matchesText("Brooklyn Nine-Nine S01", "brook")).toBe(true);
  });

  test("one typo matches for a long word", () => {
    expect(matchesText("Brooklyn Nine-Nine", "broklyn")).toBe(true);
  });

  test("an unrelated word does not match", () => {
    expect(matchesText("Brooklyn Nine-Nine", "pirate")).toBe(false);
  });

  test("an empty query matches everything", () => {
    expect(matchesText("anything", "")).toBe(true);
  });
});

describe("oneEditApart", () => {
  test("one added letter", () => {
    expect(oneEditApart("naruto", "narutos")).toBe(true);
  });

  test("two edits are too many", () => {
    expect(oneEditApart("naruto", "nartyto")).toBe(false);
  });
});

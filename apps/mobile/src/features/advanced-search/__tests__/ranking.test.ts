import { describe, expect, test } from "bun:test";
import {
  boostFor,
  fuseRanked,
  reciprocalRankFusion,
} from "@/features/advanced-search/ranking";

describe("reciprocal rank fusion", () => {
  test("a title high in both lists wins", () => {
    const fused = reciprocalRankFusion([
      [
        { id: "a", score: 9 },
        { id: "b", score: 5 },
      ],
      [
        { id: "b", score: 0.9 },
        { id: "c", score: 0.8 },
      ],
    ]);
    expect(fused.get("b")).toBeGreaterThan(fused.get("a") ?? 0);
    expect(fused.get("b")).toBeGreaterThan(fused.get("c") ?? 0);
  });

  test("an empty list adds nothing", () => {
    const fused = reciprocalRankFusion([[], [{ id: "a", score: 1 }]]);
    expect(fused.size).toBe(1);
  });
});

describe("fuseRanked", () => {
  test("an exact name always comes first, whatever the cosine says", () => {
    const ranked = fuseRanked({
      exact: ["got"],
      keyword: [{ id: "got", score: 100 }],
      semantic: [{ id: "thrones", score: 0.99 }],
    });
    expect(ranked[0].id).toBe("got");
    expect(ranked[0].exact).toBe(true);
  });

  test("semantic hits below the threshold are dropped", () => {
    const ranked = fuseRanked({
      exact: [],
      keyword: [],
      semantic: [
        { id: "good", score: 0.8 },
        { id: "junk", score: 0.1 },
      ],
      minSemantic: 0.34,
    });
    expect(ranked.map((row) => row.id)).toEqual(["good"]);
  });

  test("hidden titles never appear", () => {
    const ranked = fuseRanked({
      exact: ["hidden"],
      keyword: [{ id: "hidden", score: 50 }],
      semantic: [{ id: "hidden", score: 0.9 }],
      hidden: new Set(["hidden"]),
    });
    expect(ranked).toHaveLength(0);
  });

  test("boosts change the order of two equal rows", () => {
    const without = fuseRanked({
      exact: [],
      keyword: [{ id: "a", score: 5 }],
      semantic: [{ id: "b", score: 0.5 }],
    });
    const withBoost = fuseRanked({
      exact: [],
      keyword: [{ id: "a", score: 5 }],
      semantic: [{ id: "b", score: 0.5 }],
      boosts: new Map([["b", 1]]),
    });
    expect(without[0].id).toBe("a");
    expect(withBoost[0].id).toBe("b");
  });

  test("the same input always gives the same order", () => {
    const input = {
      exact: [],
      keyword: [
        { id: "b", score: 5 },
        { id: "a", score: 5 },
      ],
      semantic: [],
    };
    expect(fuseRanked(input).map((row) => row.id)).toEqual(
      fuseRanked(input).map((row) => row.id),
    );
  });
});

describe("boostFor", () => {
  test("a Cue outranks a download, and a finished title is demoted", () => {
    expect(
      boostFor({
        isCue: true,
        inLibrary: false,
        inHistory: false,
        finished: false,
      }),
    ).toBeGreaterThan(
      boostFor({
        isCue: false,
        inLibrary: false,
        inHistory: false,
        finished: false,
      }),
    );
    expect(
      boostFor({
        isCue: false,
        inLibrary: false,
        inHistory: true,
        finished: true,
      }),
    ).toBeLessThan(
      boostFor({
        isCue: false,
        inLibrary: false,
        inHistory: true,
        finished: false,
      }),
    );
  });
});

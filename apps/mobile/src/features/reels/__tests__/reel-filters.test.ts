import { beforeEach, describe, expect, mock, test } from "bun:test";
import { SHOW_ALL_MOMENTS_HREF } from "@/features/reels/reel-filters";

interface HookSlot {
  kind: "state" | "memo";
  value: unknown;
  deps?: unknown[];
}

let hookSlots: HookSlot[] = [];
let hookCursor = 0;

const sameDeps = (left?: unknown[], right?: unknown[]) =>
  left != null &&
  right != null &&
  left.length === right.length &&
  left.every((value, index) => Object.is(value, right[index]));

const reactMock = {
  useMemo: <T>(factory: () => T, deps?: unknown[]): T => {
    const index = hookCursor++;
    const slot = hookSlots[index];
    if (slot?.kind !== "memo" || !sameDeps(slot.deps, deps)) {
      const value = factory();
      hookSlots[index] = { kind: "memo", value, deps };
      return value;
    }
    return slot.value as T;
  },
  useState: <T>(initial: T | (() => T)) => {
    const index = hookCursor++;
    if (!hookSlots[index]) {
      hookSlots[index] = {
        kind: "state",
        value: typeof initial === "function" ? (initial as () => T)() : initial,
      };
    }
    const slot = hookSlots[index];
    const setState = (next: T | ((previous: T) => T)) => {
      slot.value =
        typeof next === "function"
          ? (next as (previous: T) => T)(slot.value as T)
          : next;
    };
    return [slot.value as T, setState] as const;
  },
};

mock.module("react", () => ({ default: reactMock, ...reactMock }));
mock.module("@/features/moments/group-by-media", () => ({
  episodeLabel: () => "",
}));
mock.module("@/features/search/engine", () => ({
  normalizeQuery: (value: string) => value.trim().toLowerCase(),
}));
mock.module("@/lib/format", () => ({
  formatTime: (value: number) => String(value),
}));
mock.module("@/lib/share", () => ({
  momentShareUrl: () => "cue://share",
}));
let reelState: Record<string, unknown> = {};
mock.module(
  "@/features/reels/components/use-use-reel-screen-state-part",
  () => ({ useReelScreenStatePart: () => reelState }),
);

const { useReelScreenStatePart2 } = await import(
  "@/features/reels/components/use-use-reel-screen-state-part-2"
);

const categoryNameById = new Map<string, string>();
const makeMoment = (id: string, title: string, liked: boolean) => ({
  id,
  title,
  kind: "video",
  startSeconds: 0,
  endSeconds: 8,
  liked,
  origin: "mine",
  path: `/moments/${id}.mp4`,
  rewatchCount: 0,
});
const moments = [
  makeMoment("aurora", "Aurora Drift", true),
  makeMoment("ember", "Ember Road", false),
  makeMoment("ocean", "Ocean Light", false),
];

const baseState = {
  query: "",
  categoryFilter: null,
  likedOnly: false,
  kindFilter: null,
  originFilter: null,
  startId: undefined,
  sharedData: null,
  height: 1560,
  insets: { top: 0, bottom: 0, left: 0, right: 0 },
  isFocused: true,
  moments,
  setMomentLiked: () => {},
  addMoment: () => {},
  categoryNameById,
};

describe("reel Show all moments filter reset", () => {
  beforeEach(() => {
    hookSlots = [];
    hookCursor = 0;
    reelState = { ...baseState, originFilter: "shared" };
  });

  test("clearing the filter rebuilds the reel with every moment", () => {
    hookCursor = 0;
    let result = useReelScreenStatePart2();
    expect(result.entries).toEqual([]);
    expect(result.pages).toEqual([]);

    // "Show all moments" opens /reel with empty filter params.
    reelState = { ...baseState, originFilter: null };
    hookCursor = 0;
    result = useReelScreenStatePart2();

    expect(result.entries.map((entry) => entry.title)).toEqual([
      "Aurora Drift",
      "Ember Road",
      "Ocean Light",
    ]);
    expect(result.pages).toHaveLength(3);
  });

  test("Show all moments clears every reel filter parameter", () => {
    const url = new URL(SHOW_ALL_MOMENTS_HREF, "https://cue.local");
    expect(url.pathname).toBe("/reel");
    expect([...url.searchParams.keys()].sort()).toEqual([
      "category",
      "kind",
      "liked",
      "origin",
      "q",
      "shared",
      "start",
    ]);
    for (const value of url.searchParams.values()) {
      expect(value).toBe("");
    }
  });
});

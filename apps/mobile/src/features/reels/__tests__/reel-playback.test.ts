import { describe, expect, test } from "bun:test";
import {
  type ReelPlaybackControls,
  toggleReelPlayback,
} from "@/features/reels/reel-playback";
import type { ReelEntry } from "@/features/reels/types";

const entry: ReelEntry = {
  id: "moment-1",
  title: "Rio",
  start: 12,
  end: 20,
  liked: false,
};

const setup = (overrides: Partial<ReelPlaybackControls> = {}) => {
  const calls = {
    rewatches: [] as ReelEntry[],
    togglePaused: 0,
    ended: [] as boolean[],
    positions: [] as number[],
    seeks: [] as number[],
  };
  const controls: ReelPlaybackControls = {
    entry,
    isPhoto: false,
    ended: false,
    paused: false,
    rangeStart: entry.start,
    videoRef: {
      current: {
        seek: (time) => {
          calls.seeks.push(time);
        },
      },
    },
    onRewatch: (target) => {
      calls.rewatches.push(target);
    },
    onTogglePaused: () => {
      calls.togglePaused += 1;
    },
    setEnded: (ended) => {
      calls.ended.push(ended);
    },
    setPosition: (time) => {
      calls.positions.push(time);
    },
    ...overrides,
  };
  return { calls, controls };
};

describe("toggleReelPlayback", () => {
  test("a tap on a video toggles pause or resume without seeking", () => {
    const { calls, controls } = setup();
    toggleReelPlayback(controls);
    expect(calls.togglePaused).toBe(1);
    expect(calls.rewatches).toEqual([]);
    expect(calls.ended).toEqual([]);
    expect(calls.positions).toEqual([]);
    expect(calls.seeks).toEqual([]);
  });

  test("a tap on a photo does nothing", () => {
    const { calls, controls } = setup({ isPhoto: true });
    toggleReelPlayback(controls);
    expect(calls.togglePaused).toBe(0);
    expect(calls.rewatches).toEqual([]);
  });

  test("a tap at the end replays from the moment start and counts a rewatch", () => {
    const { calls, controls } = setup({ ended: true });
    toggleReelPlayback(controls);
    expect(calls.rewatches).toEqual([entry]);
    expect(calls.ended).toEqual([false]);
    expect(calls.positions).toEqual([entry.start]);
    expect(calls.seeks).toEqual([entry.start]);
    expect(calls.togglePaused).toBe(0);
  });

  test("a replay also resumes when the reel was paused", () => {
    const { calls, controls } = setup({ ended: true, paused: true });
    toggleReelPlayback(controls);
    expect(calls.rewatches).toEqual([entry]);
    expect(calls.togglePaused).toBe(1);
  });
});

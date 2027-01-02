import { describe, expect, test } from "bun:test";
import {
  compareSourceHealth,
  evaluateSourceHealth,
  sortSourcesByHealth,
} from "@/features/media/services/pick-source/source-health";
import type { MovieTorrent } from "@/types/movie";

const source = (overrides: Partial<MovieTorrent> = {}): MovieTorrent => ({
  url: "",
  hash: "a".repeat(40),
  quality: "1080p",
  type: "video",
  seeds: 1,
  peers: 0,
  size: "",
  size_bytes: 0,
  date_uploaded: "",
  date_uploaded_unix: 0,
  ...overrides,
});

describe("evaluateSourceHealth", () => {
  test("a source with no seeds is dead even with strong metadata", () => {
    const health = evaluateSourceHealth(
      source({
        seeds: 0,
        peers: 100,
        trusted: true,
        uploader: "someone",
        downloads: 5000,
        comments: 20,
      }),
    );
    expect(health).toEqual({ score: 0, level: "dead", label: "Dead" });
  });

  test("one seed with no extra signals is weak", () => {
    expect(evaluateSourceHealth(source())).toEqual({
      score: 25,
      level: "weak",
      label: "Weak",
    });
  });

  test("health levels follow the score thresholds", () => {
    const fair = evaluateSourceHealth(source({ seeds: 15 }));
    const good = evaluateSourceHealth(source({ seeds: 15, peers: 15 }));
    const excellent = evaluateSourceHealth(
      source({ seeds: 100, trusted: true }),
    );
    expect(fair).toEqual({ score: 55, level: "fair", label: "Fair" });
    expect(good).toEqual({ score: 63, level: "good", label: "Good" });
    expect(excellent).toEqual({
      score: 85,
      level: "excellent",
      label: "Excellent",
    });
  });

  test("metadata adds bonuses and the score stays capped at 100", () => {
    const mixed = evaluateSourceHealth(
      source({
        seeds: 1,
        peers: 1,
        trusted: true,
        uploader: "someone",
        downloads: 999,
        comments: 4,
      }),
    );
    expect(mixed).toEqual({ score: 51, level: "fair", label: "Fair" });

    const capped = evaluateSourceHealth(
      source({
        seeds: 100,
        peers: 50,
        trusted: true,
        uploader: "someone",
        downloads: 100_000,
        comments: 10,
      }),
    );
    expect(capped).toEqual({
      score: 100,
      level: "excellent",
      label: "Excellent",
    });
  });
});

describe("source health sorting", () => {
  test("orders by score, then seeds, then peers without changing the input", () => {
    const strong = source({ hash: "1".repeat(40), seeds: 8 });
    const seedTieHigh = source({ hash: "2".repeat(40), seeds: 2, peers: 0 });
    const seedTieLow = source({ hash: "3".repeat(40), seeds: 1, peers: 8 });
    const peerTieHigh = source({ hash: "4".repeat(40), seeds: 1, peers: 5 });
    const peerTieLow = source({ hash: "5".repeat(40), seeds: 1, peers: 4 });
    const dead = source({ hash: "6".repeat(40), seeds: 0, peers: 100 });
    const input = [
      dead,
      peerTieLow,
      seedTieLow,
      strong,
      peerTieHigh,
      seedTieHigh,
    ];
    const snapshot = input.map((item) => item.hash);

    expect(evaluateSourceHealth(seedTieHigh).score).toBe(31);
    expect(evaluateSourceHealth(seedTieLow).score).toBe(31);
    expect(evaluateSourceHealth(peerTieHigh).score).toBe(30);
    expect(evaluateSourceHealth(peerTieLow).score).toBe(30);
    expect(sortSourcesByHealth(input).map((item) => item.hash)).toEqual([
      strong.hash,
      seedTieHigh.hash,
      seedTieLow.hash,
      peerTieHigh.hash,
      peerTieLow.hash,
      dead.hash,
    ]);
    expect(input.map((item) => item.hash)).toEqual(snapshot);
  });

  test("compareSourceHealth ignores missing signals", () => {
    const first = source({ seeds: 0 });
    const second = source({ seeds: 0 });
    expect(compareSourceHealth(first, second)).toBe(0);
  });
});

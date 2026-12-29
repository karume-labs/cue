import { beforeEach, describe, expect, mock, test } from "bun:test";
import { makeMovie, makeTorrent } from "@/lib/test-fixtures";
import type { MovieTorrent } from "@/types/movie";

const saved = new Map<string, string>();
mock.module("react-native-mmkv", () => ({
  createMMKV: () => ({
    set: (key: string, value: string) => {
      saved.set(key, value);
    },
    getString: (key: string) => saved.get(key),
    remove: (key: string) => {
      saved.delete(key);
    },
  }),
}));

mock.module("~/modules/torrent-daemon", () => ({ default: {} }));
mock.module("@/services/stream-service", () => ({
  StreamService: { hasActiveStream: () => false },
}));
mock.module("@/services/daemon", () => ({
  ensureTorrentDaemon: async () => {},
}));
mock.module("@/features/media/services/pack-files", () => ({
  probeTorrentFiles: async () => [],
  findFileForEpisode: () => undefined,
}));

const { findNextFailoverSource, hasNextFailoverSource } = await import(
  "@/features/player/hooks/playback-failover-source"
);

const movieWith = (torrents: MovieTorrent[]) => makeMovie({ torrents });

beforeEach(() => {
  saved.clear();
});

describe("failover source selection", () => {
  test("excludes the failed hash and picks the next healthy source", async () => {
    const failed = makeTorrent({
      hash: "AAAA0000",
      quality: "1080p",
      seeds: 50,
      kind: "movie",
    });
    const backup = makeTorrent({
      hash: "BBBB1111",
      quality: "720p",
      seeds: 8,
      kind: "movie",
    });
    const movie = movieWith([failed, backup]);

    expect(hasNextFailoverSource(movie, null, null, [failed.hash])).toBe(true);
    const next = await findNextFailoverSource(movie, null, null, "1080p", [
      "aaaa0000",
    ]);
    expect(next?.hash).toBe(backup.hash);
    expect(next?.magnet).toContain("bbbb1111");
  });

  test("filters to healthy sources and rejects dead ones as failover", async () => {
    const dead = makeTorrent({
      hash: "DEAD0000",
      quality: "1080p",
      seeds: 0,
      kind: "movie",
    });
    const alive = makeTorrent({
      hash: "LIVE0000",
      quality: "480p",
      seeds: 2,
      kind: "movie",
    });
    const movie = movieWith([dead, alive]);

    const next = await findNextFailoverSource(movie, null, null, "1080p", []);
    expect(next?.hash).toBe(alive.hash);
    expect(hasNextFailoverSource(movie, null, null, [alive.hash])).toBe(false);
    expect(
      await findNextFailoverSource(movie, null, null, "1080p", [alive.hash]),
    ).toBeUndefined();
  });

  test("returns no next source when every source is excluded or absent", async () => {
    const only = makeTorrent({
      hash: "ONLY0000",
      quality: "720p",
      seeds: 12,
      kind: "movie",
    });
    const movie = movieWith([only]);

    expect(hasNextFailoverSource(movie, null, null, [only.hash])).toBe(false);
    expect(
      await findNextFailoverSource(movie, null, null, "720p", [only.hash]),
    ).toBeUndefined();

    const empty = movieWith([]);
    expect(hasNextFailoverSource(empty, null, null, [])).toBe(false);
    expect(
      await findNextFailoverSource(empty, null, null, "720p", []),
    ).toBeUndefined();
  });
});

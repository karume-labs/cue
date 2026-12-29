import { describe, expect, test } from "bun:test";
import {
  hasNoPeersForSource,
  NO_PEER_MESSAGE,
  playbackErrorMessage,
} from "@/features/player/hooks/playback-source-error";
import { makeMovie, makeTorrent } from "@/lib/test-fixtures";

describe("0-seed source fail-fast", () => {
  test("matches a 0-seed torrent by hash regardless of case", () => {
    const movie = makeMovie({
      torrents: [
        makeTorrent({ hash: "AAAA0000", seeds: 0 }),
        makeTorrent({ hash: "BBBB1111", seeds: 5 }),
      ],
    });

    expect(hasNoPeersForSource(movie, "aaaa0000")).toBe(true);
    expect(hasNoPeersForSource(movie, "BBBB1111")).toBe(false);
  });

  test("ignores a missing movie, hash or unknown torrent", () => {
    const movie = makeMovie({
      torrents: [makeTorrent({ hash: "AAAA0000", seeds: 0 })],
    });

    expect(hasNoPeersForSource(undefined, "aaaa0000")).toBe(false);
    expect(hasNoPeersForSource(movie, null)).toBe(false);
    expect(hasNoPeersForSource(movie, "CCCC2222")).toBe(false);
  });

  test("uses the clear no-peer message for a metadata timeout", () => {
    const error = new Error("timed out waiting for torrent metadata");

    expect(playbackErrorMessage(error)).toBe(NO_PEER_MESSAGE);
    expect(NO_PEER_MESSAGE).toContain("0 seeds");
  });
});

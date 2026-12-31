import { describe, expect, mock, test } from "bun:test";

import type { Moment } from "@/stores/moments-store";

mock.module("react-native", () => ({
  Platform: { OS: "android" },
  Share: { share: async () => ({ action: "sharedAction" }) },
}));

const { decodeSharedMoment } = await import("@/lib/share");

const { decodeMomentToken } = await import("@/lib/share-moment-token");

const moment: Moment = {
  id: "moment-1",
  mediaId: "movie:550",
  mediaType: "movie",
  tmdbId: 550,
  title: "Fight Club",
  season: undefined,
  episode: undefined,
  startSeconds: 120.25,
  endSeconds: 138.5,
  path: "",
  exported: false,
  kind: "video",
  createdAt: "2026-12-26T00:00:00.000Z",
  note: "The first rule",
  mode: "stream",
  hash: "a1b2c3d4e5f60718293a4b5c6d7e8f9012345678",
  fileIndex: 2,
};

describe("short shared links (part 2)", () => {
  test("older JSON moment links still decode", () => {
    const legacy = encodeURIComponent(
      JSON.stringify({
        v: 1,
        title: "Old moment",
        note: "From an older link",
        start: 10,
        end: 20,
        mode: "stream",
        hash: moment.hash,
        magnet: "magnet:?xt=urn:btih:legacy",
        mediaType: "movie",
        tmdbId: 550,
      }),
    );
    const decoded = decodeSharedMoment(legacy);
    expect(decoded?.title).toBe("Old moment");
    expect(decoded?.note).toBe("From an older link");
    expect(decoded?.magnet).toBe("magnet:?xt=urn:btih:legacy");
  });

  test("a broken token is rejected", () => {
    expect(decodeSharedMoment("not-a-moment")).toBeNull();
    expect(decodeMomentToken("")).toBeNull();
  });
});

import { describe, expect, test } from "bun:test";
import { deepLinkRoute } from "@shared/deep-links";
import { episodeShareRoute } from "@/lib/share-preview";

describe("episode share links", () => {
  test("the website's episode share link opens the same show, season and episode", () => {
    for (const [show, episode] of [
      ["breaking-bad-1396", "s2e3"],
      ["1396", "s1e1"],
      ["general-hospital-4189", "s5e66"],
    ]) {
      const share = episodeShareRoute(show, episode);
      expect(share.valid).toBe(true);
      expect(deepLinkRoute(share.deepLink, 42)).toEqual({
        pathname: `/media/tv/${share.tmdbId}`,
        params: {
          season: String(share.season),
          episode: String(share.episode),
          focus: "42",
        },
      });
    }
  });
});

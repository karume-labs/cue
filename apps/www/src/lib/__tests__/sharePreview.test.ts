import { describe, expect, test } from "bun:test";
import { encodeClipToken } from "../shareClipToken";
import {
  buildShareTags,
  cardTargetForSegments,
  clipShareRoute,
  episodeShareRoute,
  movieShareRoute,
  openLinkShareMeta,
  type ShareTag,
  shareAssetUrl,
  tvShareRoute,
} from "../sharePreview";

const tagContent = (tags: ShareTag[], key: string): string | undefined =>
  tags.find((tag) => tag.property === key)?.content ??
  tags.find((tag) => tag.name === key)?.content;

describe("OG tags and preview routes", () => {
  test("a movie route builds movie OG tags and card URL", () => {
    const route = movieShareRoute("550");
    expect(route).toEqual({
      valid: true,
      tmdbId: 550,
      imagePath: "share-card/movie/550?v=3",
      canonicalPath: "movie/550",
      deepLink: "cue://media/movie/550",
      fallbackTitle: "Movie 550",
    });

    const meta = {
      n: "Fight Club",
      k: "movie" as const,
      y: 1999,
      r: 8.4,
      d: 139,
      g: "Drama, Thriller",
      o: "A ticking-time-bomb insomniac.",
      p: "/fight-club-poster.jpg",
      b: "/fight-club-backdrop.jpg",
    };
    const share = openLinkShareMeta({
      meta,
      valid: route.valid,
      fallbackTitle: route.fallbackTitle,
    });
    expect(share.title).toBe("Fight Club (1999)");
    expect(share.ogType).toBe("video.movie");
    expect(share.imageAlt).toBe("Fight Club (1999) on Cue");
    expect(share.description).toContain("A ticking-time-bomb insomniac.");
    expect(share.description).toContain("8.4 / 10");
    expect(share.description).toContain("Drama, Thriller");

    const tags = buildShareTags({
      title: `${share.title} · Cue`,
      description: share.description,
      canonical: new URL(
        shareAssetUrl(route.canonicalPath) ?? "",
        "https://cue.karume.one",
      ),
      image: shareAssetUrl(route.imagePath),
      imageAlt: share.imageAlt,
      ogType: share.ogType,
    });
    expect(tagContent(tags, "og:title")).toBe("Fight Club (1999) · Cue");
    expect(tagContent(tags, "og:type")).toBe("video.movie");
    expect(tagContent(tags, "og:url")).toBe("https://cue.karume.one/movie/550");
    expect(tagContent(tags, "og:image")).toBe(
      "https://cue.karume.one/share-card/movie/550?v=3",
    );
    expect(tagContent(tags, "og:image:width")).toBe("1200");
    expect(tagContent(tags, "og:image:height")).toBe("630");
    expect(tagContent(tags, "og:image:alt")).toBe("Fight Club (1999) on Cue");
    expect(tagContent(tags, "twitter:card")).toBe("summary_large_image");
    expect(tagContent(tags, "twitter:title")).toBe("Fight Club (1999) · Cue");
    expect(tagContent(tags, "twitter:image")).toBe(
      "https://cue.karume.one/share-card/movie/550?v=3",
    );
    expect(tagContent(tags, "twitter:image:height")).toBe("630");
  });

  test("a show slug route keeps the slug in canonical show and episode links", () => {
    const show = tvShareRoute("breaking-bad-1396");
    expect(show).toEqual({
      valid: true,
      tmdbId: 1396,
      imagePath: "share-card/tv/1396?v=3",
      canonicalPath: "tv/breaking-bad-1396",
      deepLink: "cue://media/tv/1396",
      fallbackTitle: "TV show 1396",
    });

    const episode = episodeShareRoute("breaking-bad-1396", "s2e3");
    expect(episode).toEqual({
      valid: true,
      tmdbId: 1396,
      season: 2,
      episode: 3,
      imagePath: "share-card/tv/1396/s2e3?v=3",
      canonicalPath: "tv/breaking-bad-1396/s2e3",
      deepLink: "cue://media/tv/1396",
      fallbackTitle: "S2E3",
    });
    expect(cardTargetForSegments(["tv", "breaking-bad-1396"])).toEqual({
      mediaType: "tv",
      tmdbId: 1396,
    });
    expect(cardTargetForSegments(["tv", "breaking-bad-1396", "s2e3"])).toEqual({
      mediaType: "tv",
      tmdbId: 1396,
      season: 2,
      episode: 3,
    });
    expect(tvShareRoute("breaking-bad")).toEqual({
      valid: false,
      deepLink: "",
    });
    expect(tvShareRoute("-1396")).toEqual({ valid: false, deepLink: "" });
    expect(tvShareRoute("breaking-bad-0")).toEqual({
      valid: false,
      deepLink: "",
    });
  });

  test("legacy numeric show links still work", () => {
    expect(tvShareRoute("1396")).toMatchObject({
      valid: true,
      tmdbId: 1396,
      canonicalPath: "tv/1396",
    });
    expect(episodeShareRoute("1396", "s2e3")).toMatchObject({
      valid: true,
      tmdbId: 1396,
      canonicalPath: "tv/1396/s2e3",
    });
  });

  test("an episode route builds the episode label, card path and TV OG tags", () => {
    const route = episodeShareRoute("1396", "s2e3");
    expect(route).toEqual({
      valid: true,
      tmdbId: 1396,
      season: 2,
      episode: 3,
      imagePath: "share-card/tv/1396/s2e3?v=3",
      canonicalPath: "tv/1396/s2e3",
      deepLink: "cue://media/tv/1396",
      fallbackTitle: "S2E3",
    });

    const meta = {
      n: "Breaking Bad · S2E3",
      k: "tv" as const,
      y: 2008,
      r: 9.1,
      d: 48,
      g: "Drama, Crime",
      o: "Episode overview",
      p: "/breaking-bad-poster.jpg",
      b: "/episode-still.jpg",
    };
    const share = openLinkShareMeta({
      meta,
      valid: route.valid,
      fallbackTitle: route.fallbackTitle,
    });
    const tags = buildShareTags({
      title: `${share.title} · Cue`,
      description: share.description,
      canonical: new URL(
        shareAssetUrl(route.canonicalPath) ?? "",
        "https://cue.karume.one",
      ),
      image: shareAssetUrl(route.imagePath),
      imageAlt: share.imageAlt,
      ogType: share.ogType,
    });

    expect(share.title).toBe("Breaking Bad · S2E3 (2008)");
    expect(share.ogType).toBe("video.tv_show");
    expect(tagContent(tags, "og:title")).toBe(
      "Breaking Bad · S2E3 (2008) · Cue",
    );
    expect(tagContent(tags, "og:type")).toBe("video.tv_show");
    expect(tagContent(tags, "og:url")).toBe(
      "https://cue.karume.one/tv/1396/s2e3",
    );
    expect(tagContent(tags, "og:image")).toBe(
      "https://cue.karume.one/share-card/tv/1396/s2e3?v=3",
    );
    expect(tagContent(tags, "twitter:image")).toBe(
      "https://cue.karume.one/share-card/tv/1396/s2e3?v=3",
    );
    expect(tagContent(tags, "og:image:alt")).toBe(
      "Breaking Bad · S2E3 (2008) on Cue",
    );
    expect(episodeShareRoute("1396", "s0e3")).toEqual({
      valid: false,
      deepLink: "",
    });
  });

  test("a clip route reads the token and builds clip OG tags with its note", () => {
    const token = encodeClipToken({
      title: "Fight Club",
      note: "The first rule",
      start: 120.25,
      end: 138.5,
      mode: "stream",
      hash: "a1b2c3d4e5f60718293a4b5c6d7e8f9012345678",
      mediaType: "movie",
      tmdbId: 550,
    });
    const route = clipShareRoute(token);

    expect(route.valid).toBe(true);
    expect(route.clip).toEqual({
      title: "Fight Club",
      note: "The first rule",
      start: 120.25,
      end: 138.5,
    });
    expect(route.imagePath).toBe(`share-card/clip/${token}?v=3`);
    expect(route.canonicalPath).toBe(`clip/${token}`);
    expect(route.deepLink).toBe(
      `cue://reel?shared=${encodeURIComponent(token)}`,
    );

    const share = openLinkShareMeta({
      meta: {
        n: "Fight Club",
        k: "movie",
        y: 1999,
        r: 8.4,
        d: 139,
        g: "Drama",
        o: "A ticking-time-bomb insomniac.",
        p: "/fight-club-poster.jpg",
      },
      clip: route.clip,
      valid: route.valid,
    });
    expect(share.title).toBe("Fight Club (1999)");
    expect(share.description).toContain("The first rule");
    expect(share.description).toContain("A ticking-time-bomb insomniac.");
    expect(share.ogType).toBe("video.movie");

    const tags = buildShareTags({
      title: `${share.title} · Cue`,
      description: share.description,
      canonical: new URL(
        shareAssetUrl(route.canonicalPath) ?? "",
        "https://cue.karume.one",
      ),
      image: shareAssetUrl(route.imagePath),
      imageAlt: share.imageAlt,
      ogType: share.ogType,
    });
    expect(tagContent(tags, "og:title")).toBe("Fight Club (1999) · Cue");
    expect(tagContent(tags, "og:url")).toBe(
      `https://cue.karume.one/clip/${token}`,
    );
    expect(tagContent(tags, "og:image")).toBe(
      `https://cue.karume.one/share-card/clip/${token}?v=3`,
    );
    expect(tagContent(tags, "twitter:image")).toBe(
      `https://cue.karume.one/share-card/clip/${token}?v=3`,
    );
  });

  test("a clip without TMDB metadata uses the clip title and default card", () => {
    const token = encodeClipToken({
      title: "Offline clip",
      note: "A note from the app",
      start: 5,
      end: 12,
    });
    const route = clipShareRoute(token);
    expect(route.valid).toBe(true);
    expect(route.imagePath).toBe(`share-card/clip/${token}?v=3`);

    const share = openLinkShareMeta({
      clip: route.clip,
      valid: route.valid,
    });
    expect(share.title).toBe("Offline clip");
    expect(share.description).toBe("A note from the app");
    expect(share.ogType).toBe("website");

    const tags = buildShareTags({
      title: `${share.title} · Cue`,
      description: share.description,
      canonical: new URL(
        shareAssetUrl(route.canonicalPath) ?? "",
        "https://cue.karume.one",
      ),
      image: shareAssetUrl(route.imagePath),
      ogType: share.ogType,
    });
    expect(tagContent(tags, "og:image")).toBe(
      `https://cue.karume.one/share-card/clip/${token}?v=3`,
    );
  });

  test("an invalid clip route has no card URL and default OG tags", () => {
    const route = clipShareRoute("not-a-token");
    expect(route.valid).toBe(false);
    expect(route.payload).toBeNull();
    expect(route.clip).toBeNull();
    expect(route.imagePath).toBeUndefined();
    expect(route.canonicalPath).toBeUndefined();
    expect(route.deepLink).toBe("");

    const share = openLinkShareMeta({ valid: false });
    expect(share).toEqual({
      title: "Open in Cue",
      description: "Open a shared movie, show or episode in the Cue app.",
      imageAlt: undefined,
      ogType: "website",
    });
    const tags = buildShareTags({
      title: "Open in Cue · Cue",
      description: share.description,
      canonical: new URL("https://cue.karume.one/clip/not-a-token"),
    });
    expect(tagContent(tags, "og:image")).toBe(
      "https://cue.karume.one/og.png?v=3",
    );
    expect(tagContent(tags, "twitter:image")).toBe(
      "https://cue.karume.one/twitter.png?v=3",
    );
    expect(tagContent(tags, "og:image:width")).toBe("1200");
    expect(tagContent(tags, "og:image:height")).toBe("630");
    expect(tagContent(tags, "twitter:image:width")).toBe("1200");
    expect(tagContent(tags, "twitter:image:height")).toBe("630");
  });
});

describe("card path targets", () => {
  test("movie, show, episode and clip segments map to their TMDB request", () => {
    expect(cardTargetForSegments(["movie", "550"])).toEqual({
      mediaType: "movie",
      tmdbId: 550,
    });
    expect(cardTargetForSegments(["tv", "1396"])).toEqual({
      mediaType: "tv",
      tmdbId: 1396,
    });
    expect(cardTargetForSegments(["tv", "1396", "s2e3"])).toEqual({
      mediaType: "tv",
      tmdbId: 1396,
      season: 2,
      episode: 3,
    });
    expect(cardTargetForSegments(["tv", "1396", "S2E3"])).toEqual({
      mediaType: "tv",
      tmdbId: 1396,
      season: 2,
      episode: 3,
    });

    const tvClip = encodeClipToken({
      title: "Show clip",
      start: 10,
      end: 20,
      mediaType: "tv",
      tmdbId: 1396,
      season: 2,
      episode: 3,
    });
    expect(cardTargetForSegments(["clip", tvClip])).toEqual({
      mediaType: "tv",
      tmdbId: 1396,
      season: 2,
      episode: 3,
    });

    const movieClip = encodeClipToken({
      title: "Movie clip",
      start: 10,
      end: 20,
      mediaType: "movie",
      tmdbId: 550,
    });
    expect(cardTargetForSegments(["clip", movieClip])).toEqual({
      mediaType: "movie",
      tmdbId: 550,
    });
  });

  test("bad card segments return null", () => {
    const badPaths = [
      [],
      ["movie"],
      ["movie", "abc"],
      ["movie", "0"],
      ["tv", "1396", "e3"],
      ["tv", "1396", "s0e3"],
      ["tv", "1396", "s2e3", "extra"],
      ["clip", "not-a-token"],
      ["unknown", "1"],
    ];
    for (const segments of badPaths) {
      expect(cardTargetForSegments(segments)).toBeNull();
    }
    expect(tvShareRoute("bad")).toEqual({ valid: false, deepLink: "" });
  });
});

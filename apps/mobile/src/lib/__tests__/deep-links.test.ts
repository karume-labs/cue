import { describe, expect, test } from "bun:test";
import { deepLinkRoute } from "@shared/deep-links";

describe("deepLinkRoute", () => {
  test("a release reminder tap opens the detail screen", () => {
    expect(deepLinkRoute("cue://media/movie/438631")).toEqual({
      pathname: "/media/movie/438631",
    });
    expect(deepLinkRoute("cue://media/tv/1399")).toEqual({
      pathname: "/media/tv/1399",
    });
  });

  test("an episode link selects the season and targets the episode", () => {
    expect(
      deepLinkRoute("cue://media/tv/1396?season=2&episode=3", 1234),
    ).toEqual({
      pathname: "/media/tv/1396",
      params: { season: "2", episode: "3", focus: "1234" },
    });
    expect(deepLinkRoute("cue://media/tv/breaking-bad-1396/s2e3", 99)).toEqual({
      pathname: "/media/tv/breaking-bad-1396",
      params: { season: "2", episode: "3", focus: "99" },
    });
  });

  test("an episode link without a valid season or episode opens only the show", () => {
    expect(deepLinkRoute("cue://media/tv/1396?season=0&episode=3")).toEqual({
      pathname: "/media/tv/1396",
    });
    expect(deepLinkRoute("cue://media/tv/1396?season=2")).toEqual({
      pathname: "/media/tv/1396",
    });
    expect(deepLinkRoute("cue://media/movie/550?season=2&episode=3")).toEqual({
      pathname: "/media/movie/550",
    });
  });

  test("a download notification tap opens Downloads in the Library tab", () => {
    const route = deepLinkRoute(
      "cue://downloads?downloadId=movie%3A1%3Aabc",
      1234,
    );
    expect(route).toEqual({
      pathname: "/(tabs)/library",
      params: {
        tab: "downloads",
        downloadId: "movie:1:abc",
        focus: "1234",
      },
    });
  });

  test("a widget link opens the Library tab", () => {
    expect(deepLinkRoute("cue://library?tab=downloads")).toEqual({
      pathname: "/(tabs)/library",
      params: { tab: "downloads" },
    });
  });

  test("a shared moment link with a timeframe opens the reels view", () => {
    const token = "abc+123/xyz=";
    expect(
      deepLinkRoute(`cue://reel?shared=${encodeURIComponent(token)}`),
    ).toEqual({
      pathname: "/reel",
      params: { shared: token },
    });
    expect(deepLinkRoute("cue://reel?start=moment-1")).toEqual({
      pathname: "/reel",
      params: { start: "moment-1" },
    });
  });

  test("other links are left to the router", () => {
    expect(deepLinkRoute("https://cue.karume.one")).toBeNull();
    expect(deepLinkRoute("cue://media/movie")).toBeNull();
    expect(deepLinkRoute("")).toBeNull();
  });
});

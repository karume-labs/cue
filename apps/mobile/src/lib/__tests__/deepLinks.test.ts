import { describe, expect, test } from "bun:test";
import { deepLinkRoute } from "../deepLinks";

describe("deepLinkRoute", () => {
  test("a release reminder tap opens the detail screen", () => {
    expect(deepLinkRoute("cue://media/movie/438631")).toEqual({
      pathname: "/media/movie/438631",
    });
    expect(deepLinkRoute("cue://media/tv/1399")).toEqual({
      pathname: "/media/tv/1399",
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

  test("other links are left to the router", () => {
    expect(deepLinkRoute("https://cue.karume.one")).toBeNull();
    expect(deepLinkRoute("cue://media/movie")).toBeNull();
    expect(deepLinkRoute("")).toBeNull();
  });
});

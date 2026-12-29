import { describe, expect, test } from "bun:test";
import { destinationForRoute } from "@/lib/navigation-destination";

describe("destinationForRoute", () => {
  test("names the main tabs and their pushed pages", () => {
    expect(destinationForRoute("/(tabs)/discover")).toBe("Home");
    expect(destinationForRoute("/(tabs)/library")).toBe("Library");
    expect(destinationForRoute("/(tabs)/clips")).toBe("Clips");
    expect(destinationForRoute("/(tabs)/settings")).toBe("Settings");
    expect(destinationForRoute("/(tabs)/settings/about")).toBe("About");
    expect(destinationForRoute("/(tabs)/settings/attributions")).toBe(
      "Karume Labs",
    );
    expect(destinationForRoute("/(tabs)/settings/storage")).toBe("Storage");
  });

  test("names the pages opened from buttons", () => {
    expect(destinationForRoute("/search")).toBe("Search");
    expect(destinationForRoute("/history")).toBe("Watch History");
    expect(destinationForRoute("/liked")).toBe("Liked Shows");
    expect(destinationForRoute("/continue-watching")).toBe("Continue Watching");
    expect(destinationForRoute("/cues")).toBe("Cues");
    expect(destinationForRoute("/playlists")).toBe("Playlists");
    expect(destinationForRoute("/reel")).toBe("Reels");
    expect(destinationForRoute("/advanced-search")).toBe("Advanced Search");
  });

  test("names the detail and player routes", () => {
    expect(destinationForRoute("/media/movie/550")).toBe("title details");
    expect(destinationForRoute({ pathname: "/media/tv/1399" })).toBe(
      "title details",
    );
    expect(destinationForRoute("/media/tv/1399/sources")).toBe("sources");
    expect(destinationForRoute("/media/tv/1399/season/2")).toBe("episodes");
    expect(destinationForRoute("/player/movie/550")).toBe("player");
    expect(destinationForRoute("/similar/movie/550")).toBe("More Like This");
    expect(destinationForRoute("/playlist/abc")).toBe("playlist");
  });

  test("a download deep link names Downloads and unknown routes stay quiet", () => {
    expect(destinationForRoute("/(tabs)/library?tab=downloads")).toBe(
      "Downloads",
    );
    expect(destinationForRoute("/unknown")).toBeNull();
    expect(destinationForRoute({})).toBeNull();
    expect(destinationForRoute("")).toBeNull();
  });
});

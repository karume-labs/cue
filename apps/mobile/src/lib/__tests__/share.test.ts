import { describe, expect, mock, test } from "bun:test";
import type { Movie } from "@/types/movie";

mock.module("react-native", () => ({
  Platform: { OS: "android" },
  Share: { share: async () => ({ action: "sharedAction" }) },
}));

const { shareMetaFor, storyUrlFor } = await import("../share");

const movie: Movie = {
  id: "movie:550",
  mediaType: "movie",
  tmdbId: 550,
  title: "Fight Club",
  title_english: "Fight Club",
  year: 1999,
  rating: 8.4,
  runtime: 139,
  genres: ["Drama", "Thriller"],
  summary: "An insomniac office worker and a soap maker form a fight club.",
  description_full: "",
  language: "en",
  small_cover_image: "https://image.tmdb.org/t/p/w185/poster.jpg",
  medium_cover_image: "https://image.tmdb.org/t/p/w342/poster.jpg",
  large_cover_image: "https://image.tmdb.org/t/p/w500/poster.jpg",
  background_image: "https://image.tmdb.org/t/p/original/backdrop.jpg",
  torrents: [],
};

describe("shared movie links", () => {
  test("carry the details the link preview needs", () => {
    const meta = shareMetaFor(movie, movie.title);
    expect(meta).toEqual({
      n: "Fight Club",
      k: "movie",
      y: 1999,
      r: 8.4,
      d: 139,
      g: "Drama, Thriller",
      o: "An insomniac office worker and a soap maker form a fight club.",
      p: "/poster.jpg",
      b: "/backdrop.jpg",
    });
    const url = new URL(storyUrlFor("/media/movie/550", meta));
    expect(url.origin + url.pathname).toBe("https://cue.karume.one/open");
    expect(url.searchParams.get("to")).toBe("/media/movie/550");
    expect(JSON.parse(url.searchParams.get("m") ?? "{}")).toEqual(meta);
  });

  test("an episode link previews the episode summary", () => {
    const meta = shareMetaFor(
      movie,
      "Fight Club · S1E2",
      "The second episode.",
    );
    expect(meta.n).toBe("Fight Club · S1E2");
    expect(meta.o).toBe("The second episode.");
  });

  test("a link without details stays the plain open link", () => {
    expect(storyUrlFor("/media/movie/550")).toBe(
      "https://cue.karume.one/open?to=%2Fmedia%2Fmovie%2F550",
    );
  });
});

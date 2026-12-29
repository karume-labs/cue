import { describe, expect, test } from "bun:test";
import {
  matchTitle,
  rankTitles,
  requiredWordHits,
  scoreTitle,
} from "@/features/search/engine";
import type { Movie } from "@/types/movie";

// The words of a card, without the rest of the type.
const movie = (id: string, title: string, year = 2020): Movie =>
  ({
    id,
    mediaType: "movie",
    tmdbId: Number(id.replace(/\D/g, "")) || 1,
    title,
    title_english: title,
    year,
    rating: 0,
    runtime: 0,
    genres: [],
    summary: "",
    description_full: "",
    language: "en",
    small_cover_image: "",
    medium_cover_image: "",
    large_cover_image: "",
    background_image: "",
    torrents: [],
  }) as Movie;

const titles = (items: Movie[]) => items.map((item) => item.title);

describe("matchTitle", () => {
  test("the whole query as typed beats everything", () => {
    expect(scoreTitle("The Office", "the office")).toBe(1000);
    expect(scoreTitle("The Office US", "the office")).toBe(800);
    expect(scoreTitle("A Day at The Office", "the office")).toBe(600);
  });

  test("a whole word beats a longer word that starts with it", () => {
    expect(scoreTitle("Planet", "planet")).toBeGreaterThan(
      scoreTitle("Planet Earth", "planet"),
    );
    expect(scoreTitle("Planet Earth", "planet")).toBeGreaterThan(
      scoreTitle("Interplanetary", "planet"),
    );
  });

  test("one shared word does not answer a long query", () => {
    // The reported bug: this query answered with "Home".
    const query = "home animation for the booves and planets";
    expect(scoreTitle("Home", query)).toBe(0);
    expect(scoreTitle("Home", query)).toBe(0);
  });

  test("a long query still finds a title that carries its words", () => {
    expect(
      scoreTitle("Home: Adventures with Tip & Oh", "home adventures tip oh"),
    ).toBeGreaterThan(0);
  });

  test("a typo does not turn one word into a match", () => {
    expect(scoreTitle("Boots", "booves")).toBe(0);
  });

  test("accents and punctuation do not matter", () => {
    expect(scoreTitle("Amélie", "amelie")).toBe(1000);
    expect(scoreTitle("Spider-Man", "spider man")).toBe(1000);
  });
});

describe("requiredWordHits", () => {
  test("grows with the length of the query", () => {
    expect(requiredWordHits(1)).toBe(1);
    expect(requiredWordHits(2)).toBe(2);
    expect(requiredWordHits(3)).toBe(2);
    expect(requiredWordHits(7)).toBe(4);
  });
});

describe("rankTitles", () => {
  test("the reported query does not show an unrelated title", () => {
    const results = [
      movie("1", "Home"),
      movie("2", "Planets"),
      movie("3", "Home Alone"),
    ];
    expect(
      titles(rankTitles(results, "home animation for the booves and planets")),
    ).toEqual([]);
  });

  test("exact word matches come before partial ones", () => {
    const results = [
      movie("1", "Interplanetary"),
      movie("2", "Planet Earth"),
      movie("3", "Planet"),
    ];
    expect(titles(rankTitles(results, "planet"))).toEqual([
      "Planet",
      "Planet Earth",
      "Interplanetary",
    ]);
  });

  test("a two-word query needs both words", () => {
    const results = [movie("1", "Home"), movie("2", "Home Alone")];
    expect(titles(rankTitles(results, "home alone"))).toEqual(["Home Alone"]);
  });

  test("a year in the query lifts the title from that year", () => {
    const results = [movie("1", "Dune", 1984), movie("2", "Dune", 2021)];
    expect(rankTitles(results, "dune 2021").map((item) => item.id)).toEqual([
      "2",
      "1",
    ]);
  });

  test("an empty query keeps the order it was given", () => {
    const results = [movie("1", "B"), movie("2", "A")];
    expect(titles(rankTitles(results, ""))).toEqual(["B", "A"]);
  });

  test("the same score keeps the network order", () => {
    const results = [movie("1", "Planet One"), movie("2", "Planet Two")];
    expect(titles(rankTitles(results, "planet"))).toEqual([
      "Planet One",
      "Planet Two",
    ]);
  });
});

describe("matchTitle details", () => {
  test("counts whole words and word starts", () => {
    // The whole query is not in the title, and the order differs, so this is a
    // word match.
    const match = matchTitle("Batman Begins", "begins batman");
    expect(match.exactWords).toBe(2);
    expect(match.prefixWords).toBe(0);
    expect(match.matchedWords).toBe(2);
    expect(match.queryWords).toBe(2);
    expect(match.phrase).toBe(false);
  });
});

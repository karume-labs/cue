import { describe, expect, test } from "bun:test";

import {
  normalizeTitle,
  pickTvMazeSeason,
  pickTvMazeShow,
  tvmazeYear,
} from "@/services/tvmaze/mappers";

describe("TVmaze show and season matching", () => {
  test("reads the year from an ISO date", () => {
    expect(tvmazeYear("1963-04-01")).toBe(1963);
    expect(tvmazeYear("2009-12-30")).toBe(2009);
    expect(tvmazeYear(null)).toBeUndefined();
    expect(tvmazeYear("")).toBeUndefined();
  });

  test("titles compare without case, accents or punctuation", () => {
    expect(normalizeTitle("The Office")).toBe("the office");
    expect(normalizeTitle("Grey's Anatomy")).toBe("grey s anatomy");
    expect(normalizeTitle("Law & Order")).toBe("law and order");
    expect(normalizeTitle("Pókemon")).toBe("pokemon");
  });

  test("a show with the TMDB IMDb id wins", () => {
    const show = pickTvMazeShow(
      [
        { show: { id: 1, name: "General Hospital", premiered: "1972-10-01" } },
        {
          show: {
            id: 4189,
            name: "General Hospital",
            premiered: "1963-04-01",
            externals: { imdb: "tt0056758" },
          },
        },
      ],
      { title: "General Hospital", year: 1963, imdbId: "tt0056758" },
    );
    expect(show?.id).toBe(4189);
  });

  test("a same-name show from another year is not a match", () => {
    const results = [
      {
        show: {
          id: 1,
          name: "The Office",
          premiered: "2001-07-09",
          externals: { imdb: "tt0290978" },
        },
      },
      {
        show: {
          id: 2,
          name: "The Office",
          premiered: "2005-03-24",
          externals: { imdb: "tt0386676" },
        },
      },
    ];
    expect(
      pickTvMazeShow(results, { title: "The Office", year: 2005 })?.id,
    ).toBe(2);
    expect(
      pickTvMazeShow(results, {
        title: "The Office",
        year: 2005,
        imdbId: "tt0386676",
      })?.id,
    ).toBe(2);
    expect(
      pickTvMazeShow(results, { title: "The Office", year: 2020 }),
    ).toBeUndefined();
    expect(
      pickTvMazeShow(results, { title: "Not The Office", year: 2005 }),
    ).toBeUndefined();
  });

  test("a year-numbered TVmaze season maps to the TMDB season of that year", () => {
    const seasons = [
      { id: 13081, number: 1963, premiereDate: "1963-04-01" },
      { id: 132064, number: 1984, premiereDate: "1984-01-02" },
    ];
    expect(pickTvMazeSeason(seasons, 1, 1963)?.id).toBe(13081);
    expect(pickTvMazeSeason(seasons, 22, 1984)?.id).toBe(132064);
    expect(pickTvMazeSeason(seasons, 2, 1964)).toBeUndefined();
  });
});

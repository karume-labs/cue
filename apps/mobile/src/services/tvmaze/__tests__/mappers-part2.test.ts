import { describe, expect, test } from "bun:test";

import { pickTvMazeSeason } from "@/services/tvmaze/mappers";

describe("TVmaze show and season matching (part 2)", () => {
  test("a numbered TVmaze season maps only when the year agrees", () => {
    const seasons = [
      { id: 11, number: 1, premiereDate: "2008-01-20" },
      { id: 12, number: 2, premiereDate: "2009-03-08" },
    ];
    expect(pickTvMazeSeason(seasons, 1, 2008)?.id).toBe(11);
    expect(pickTvMazeSeason(seasons, 2, 2009)?.id).toBe(12);
    expect(pickTvMazeSeason(seasons, 1, 2009)).toBeUndefined();
    expect(pickTvMazeSeason(seasons, 3, 2010)).toBeUndefined();
    expect(pickTvMazeSeason(seasons, 2)?.id).toBe(12);
  });

  test("a season with no TMDB year needs one clear number match", () => {
    const seasons = [
      { id: 21, number: 3, premiereDate: null },
      { id: 22, number: 3, premiereDate: "2022-01-01" },
    ];
    expect(pickTvMazeSeason(seasons, 3)).toBeUndefined();
  });
});

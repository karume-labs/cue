import { describe, expect, test } from "bun:test";

import { plainSummary, toTvMazeEpisode } from "@/services/tvmaze/mappers";

describe("TVmaze episode mapping", () => {
  test("keeps the data and turns the season number into the TMDB one", () => {
    const episode = toTvMazeEpisode(
      {
        id: 1393517,
        name: "Thurs Jun 27 1963",
        season: 1963,
        number: 65,
        airdate: "1963-06-27",
        runtime: 30,
        rating: { average: 7.5 },
        image: { medium: "https://static.tvmaze.com/65.jpg", original: "" },
        summary: "<p>Port Charles &amp; friends.</p>",
      },
      1,
    );
    expect(episode).toEqual({
      id: -1393517,
      name: "Thurs Jun 27 1963",
      episodeNumber: 65,
      seasonNumber: 1,
      airDate: "1963-06-27",
      overview: "Port Charles & friends.",
      rating: 7.5,
      runtime: 30,
      stillUrl: "https://static.tvmaze.com/65.jpg",
    });
  });

  test("an episode with no number is skipped", () => {
    expect(
      toTvMazeEpisode({ id: 5, name: "Special", number: null }, 1),
    ).toBeUndefined();
    expect(toTvMazeEpisode({ number: 1 }, 1)).toBeUndefined();
  });

  test("summaries lose their HTML and keep their text", () => {
    expect(plainSummary("<p>One<br>two &quot;three&quot;</p>")).toBe(
      'One two "three"',
    );
    expect(plainSummary("Alex &#39;n&#x27; Sam")).toBe("Alex 'n' Sam");
    expect(plainSummary(null)).toBe("");
  });
});

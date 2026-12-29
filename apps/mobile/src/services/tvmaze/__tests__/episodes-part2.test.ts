import { afterEach, describe, expect, test } from "bun:test";

import { fetchTvMazeSeasonEpisodes } from "@/services/tvmaze/episodes";

const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
});

const json = (data: unknown) => new Response(JSON.stringify(data));

describe("fetchTvMazeSeasonEpisodes (part 2)", () => {
  test("searches by title when the IMDb lookup fails and takes the right year", async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes("/lookup/shows?imdb=")) {
        return new Response(null, { status: 404 });
      }
      if (url === "https://api.tvmaze.com/search/shows?q=The%20Office") {
        return json([
          { show: { id: 91, name: "The Office", premiered: "2001-07-09" } },
          { show: { id: 92, name: "The Office", premiered: "2005-03-24" } },
        ]);
      }
      if (url === "https://api.tvmaze.com/shows/92/seasons") {
        return json([{ id: 501, number: 1, premiereDate: "2005-03-24" }]);
      }
      if (url === "https://api.tvmaze.com/seasons/501/episodes") {
        return json([
          {
            id: 123,
            name: "Pilot",
            number: 1,
            airdate: "2005-03-24",
            runtime: 23,
            rating: { average: 8.1 },
          },
        ]);
      }
      return new Response("not found", { status: 404 });
    }) as typeof fetch;

    const episodes = await fetchTvMazeSeasonEpisodes({
      tmdbId: 2316,
      imdbId: "tt0000000",
      title: "The Office",
      firstAirYear: 2005,
      seasonNumber: 1,
      seasonYear: 2005,
    });
    expect(episodes).toHaveLength(1);
    expect(episodes[0]).toMatchObject({
      id: -123,
      name: "Pilot",
      episodeNumber: 1,
      seasonNumber: 1,
      rating: 8.1,
    });
  });

  test("no match or a failed request gives an empty list, never an error", async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = String(input);
      if (url.startsWith("https://api.tvmaze.com/lookup/shows?imdb=")) {
        return new Response(null, { status: 404 });
      }
      if (url.startsWith("https://api.tvmaze.com/search/shows")) {
        return json([]);
      }
      throw new Error("network down");
    }) as typeof fetch;

    expect(
      await fetchTvMazeSeasonEpisodes({
        tmdbId: 424242,
        title: "No Such Show",
        seasonNumber: 1,
        seasonYear: 2020,
      }),
    ).toEqual([]);
    expect(
      await fetchTvMazeSeasonEpisodes({
        tmdbId: 515151,
        title: "",
        seasonNumber: 1,
      }),
    ).toEqual([]);
  });
});

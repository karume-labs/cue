import { afterEach, describe, expect, test } from "bun:test";

import { fetchTvMazeSeasonEpisodes } from "@/services/tvmaze/episodes";

const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
});

const json = (data: unknown) => new Response(JSON.stringify(data));

describe("fetchTvMazeSeasonEpisodes", () => {
  test("finds the show by IMDb id and maps its year season", async () => {
    const calls: string[] = [];
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = String(input);
      calls.push(url);
      if (url.startsWith("https://api.tvmaze.com/lookup/shows?imdb=")) {
        return json({ id: 4189, name: "General Hospital" });
      }
      if (url === "https://api.tvmaze.com/shows/4189/seasons") {
        return json([
          { id: 13081, number: 1963, premiereDate: "1963-04-01" },
          { id: 132215, number: 1978, premiereDate: null },
        ]);
      }
      if (url === "https://api.tvmaze.com/seasons/13081/episodes") {
        return json([
          {
            id: 1393515,
            name: "Ep. #1",
            number: 1,
            airdate: "1963-04-01",
            runtime: 30,
            rating: { average: null },
          },
          {
            id: 1393516,
            name: "Ep. #2",
            number: 2,
            airdate: "1963-04-02",
            runtime: 30,
            rating: { average: null },
          },
          {
            id: 1393517,
            name: "Thurs Jun 27 1963",
            number: 65,
            airdate: "1963-06-27",
            runtime: 30,
            rating: { average: null },
          },
          {
            id: 1393518,
            name: "Fri Jun 28 1963",
            number: 66,
            airdate: "1963-06-28",
            runtime: 30,
            rating: { average: null },
          },
        ]);
      }
      return new Response("not found", { status: 404 });
    }) as typeof fetch;

    const lookup = {
      tmdbId: 987,
      imdbId: "tt0056758",
      title: "General Hospital",
      firstAirYear: 1963,
      seasonNumber: 1,
      seasonYear: 1963,
    };
    const episodes = await fetchTvMazeSeasonEpisodes(lookup);
    expect(episodes.map((episode) => episode.episodeNumber)).toEqual([
      1, 2, 65, 66,
    ]);
    expect(episodes[2]).toMatchObject({
      id: -1393517,
      seasonNumber: 1,
      airDate: "1963-06-27",
      name: "Thurs Jun 27 1963",
    });
    expect(calls.length).toBe(3);

    // A second open of the same season reads the per-run caches.
    const again = await fetchTvMazeSeasonEpisodes(lookup);
    expect(again.map((episode) => episode.episodeNumber)).toEqual([
      1, 2, 65, 66,
    ]);
    expect(calls.length).toBe(3);
  });
});

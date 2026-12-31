import { File } from "expo-file-system";
import { cacheDir } from "@/services/tmdb/cache-helpers";

export interface CachedEpisode {
  season: number;
  episode: number;
  name: string;
  overview: string;
}

const SEASON_KEY = /^\/tv\/(\d+)\/season\/(\d+)/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/**
 * Reads the episode lists already saved in the TMDB disk cache. Search uses
 * them to find a show by its episode titles and episode descriptions without
 * making a network call for every title on the page.
 */
export const readCachedEpisodes = (): Map<number, CachedEpisode[]> => {
  const result = new Map<number, CachedEpisode[]>();
  try {
    const dir = cacheDir();
    if (!dir.exists) return result;
    for (const entry of dir.list()) {
      if (!(entry instanceof File)) continue;
      let parsed: unknown;
      try {
        parsed = JSON.parse(entry.textSync());
      } catch {
        continue;
      }
      if (!isRecord(parsed) || typeof parsed.key !== "string") continue;
      const match = SEASON_KEY.exec(parsed.key);
      if (!match || !isRecord(parsed.data)) continue;
      const episodes = parsed.data.episodes;
      if (!Array.isArray(episodes)) continue;
      const tmdbId = Number(match[1]);
      const season = Number(match[2]);
      const list = result.get(tmdbId) ?? [];
      for (const item of episodes) {
        if (!isRecord(item)) continue;
        const name = typeof item.name === "string" ? item.name.trim() : "";
        if (!name) continue;
        list.push({
          season:
            typeof item.season_number === "number"
              ? item.season_number
              : season,
          episode:
            typeof item.episode_number === "number" ? item.episode_number : 0,
          name,
          overview:
            typeof item.overview === "string" ? item.overview.trim() : "",
        });
      }
      result.set(tmdbId, list);
    }
  } catch (error) {
    console.warn("[search] episode cache read failed", error);
  }
  for (const list of result.values()) {
    list.sort((a, b) => a.season - b.season || a.episode - b.episode);
  }
  return result;
};

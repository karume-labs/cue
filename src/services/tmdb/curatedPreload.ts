import { Image } from "react-native";
import { CURATED_PICKS } from "@/features/curated/CuratedPicks";
import { loadTmdbKey } from "@/services/TmdbKeyStore";
import {
  curatedCount,
  curatedKey,
  hasCurated,
  writeCurated,
} from "@/services/tmdb/curatedCache";
import { fetchMediaDetail } from "@/services/tmdb/endpoints";

// Loads every pick into `tmdb-cache/curated` so the curated rows render from
// disk with no waiting. Runs on app start, after a key is saved and after
// "Clear cache". Tries again with backoff when a pick fails.

let running = false;
let attempt = 0;

const BACKOFF_MS = [2_000, 8_000, 30_000];

export const preloadCuratedPicks = async (reason = "start"): Promise<void> => {
  if (running) return;
  running = true;
  const started = Date.now();
  let done = 0;
  let failed = 0;
  try {
    const apiKey = await loadTmdbKey();
    if (!apiKey) {
      console.info(`[curated] preload skipped (${reason}): no TMDB key`);
      return;
    }
    console.info(
      `[curated] preload start (${reason}) have=${curatedCount()}/${CURATED_PICKS.length}`,
    );
    for (const pick of CURATED_PICKS) {
      const key = curatedKey(pick.type, pick.tmdbId);
      if (hasCurated(key)) {
        done += 1;
        continue;
      }
      try {
        const movie = await fetchMediaDetail(pick.type, pick.tmdbId);
        writeCurated(key, movie);
        const poster = movie.medium_cover_image || movie.small_cover_image;
        if (poster) Image.prefetch(poster).catch(() => {});
        done += 1;
      } catch {
        failed += 1;
      }
    }
    console.info(
      `[curated] preload done (${reason}) cached=${done} failed=${failed} ms=${Date.now() - started}`,
    );
    if (failed > 0) {
      const delay = BACKOFF_MS[Math.min(attempt, BACKOFF_MS.length - 1)];
      attempt += 1;
      setTimeout(() => {
        preloadCuratedPicks("retry");
      }, delay);
    } else {
      attempt = 0;
    }
  } finally {
    running = false;
  }
};

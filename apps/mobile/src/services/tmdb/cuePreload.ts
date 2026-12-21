import { Image } from "react-native";
import { getCues } from "@/features/cues/cueData";
import { primeCueMovie } from "@/features/cues/useCues";
import { loadTmdbKey } from "@/services/TmdbKeyStore";
import {
  cueCacheCount,
  cueCacheKey,
  readCue,
  writeCue,
} from "@/services/tmdb/cueCache";
import { fetchMediaDetail } from "@/services/tmdb/endpoints";

// Loads every Cue into `tmdb-cache/cues` so the Cues render from disk with no
// waiting. Runs on app start, after a key is saved, after a new Cues list and
// after "Clear cache". Tries again with backoff when a Cue fails.

let running = false;
let attempt = 0;

const BACKOFF_MS = [2_000, 8_000, 30_000];

export const preloadCues = async (reason = "start"): Promise<void> => {
  if (running) return;
  running = true;
  const started = Date.now();
  let done = 0;
  let failed = 0;
  try {
    const apiKey = await loadTmdbKey();
    if (!apiKey) {
      console.info(`[cues] preload skipped (${reason}): no TMDB key`);
      return;
    }
    const cueList = getCues();
    console.info(
      `[cues] preload start (${reason}) have=${cueCacheCount()}/${cueList.length}`,
    );
    for (const cue of cueList) {
      const key = cueCacheKey(cue.type, cue.tmdbId);
      // A readable, mapped entry counts as done; readCue drops files from
      // older builds, so those are fetched again here instead of being kept.
      if (readCue(key)) {
        done += 1;
        continue;
      }
      try {
        const movie = await fetchMediaDetail(cue.type, cue.tmdbId);
        writeCue(key, movie);
        primeCueMovie(cue.type, cue.tmdbId, movie);
        const poster = movie.medium_cover_image || movie.small_cover_image;
        if (poster) Image.prefetch(poster).catch(() => {});
        done += 1;
      } catch {
        failed += 1;
      }
    }
    console.info(
      `[cues] preload done (${reason}) cached=${done} failed=${failed} ms=${Date.now() - started}`,
    );
    if (failed > 0) {
      const delay = BACKOFF_MS[Math.min(attempt, BACKOFF_MS.length - 1)];
      attempt += 1;
      setTimeout(() => {
        preloadCues("retry");
      }, delay);
    } else {
      attempt = 0;
    }
  } finally {
    running = false;
  }
};

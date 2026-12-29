import { Image } from "react-native";
import { getCues } from "@/features/cues/cue-data";
import { primeCueMovie } from "@/features/cues/use-cues";
import { cueCacheKey, readCue, writeCue } from "@/services/tmdb/cue-cache";
import { fetchMediaDetail } from "@/services/tmdb/endpoints";
import { loadTmdbKey } from "@/services/tmdb-key-store";

// Loads every Cue into `tmdb-cache/cues` so the Cues render from disk with no
// waiting. Runs on app start, after a key is saved, after a new Cues list and
// after "Clear cache". Tries again with backoff when a Cue fails.

let running = false;
let attempt = 0;

const BACKOFF_MS = [2_000, 8_000, 30_000];

export const preloadCues = async (_reason = "start"): Promise<void> => {
  if (running) return;
  running = true;
  const _started = Date.now();
  let _done = 0;
  let failed = 0;
  try {
    const apiKey = await loadTmdbKey();
    if (!apiKey) {
      return;
    }
    const cueList = getCues();
    for (const cue of cueList) {
      const key = cueCacheKey(cue.type, cue.tmdbId);
      // A readable, mapped entry counts as done; readCue drops files from
      // older builds, so those are fetched again here instead of being kept.
      if (readCue(key)) {
        _done += 1;
        continue;
      }
      try {
        const movie = await fetchMediaDetail(cue.type, cue.tmdbId);
        writeCue(key, movie);
        primeCueMovie(cue.type, cue.tmdbId, movie);
        const poster = movie.medium_cover_image || movie.small_cover_image;
        if (poster) Image.prefetch(poster).catch(() => {});
        _done += 1;
      } catch {
        failed += 1;
      }
    }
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

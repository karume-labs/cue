import { File } from "expo-file-system";
import type {
  AutoSubtitle,
  StremioSubtitle,
} from "@/services/subtitles/auto-fetch-part1";
import {
  BASE_URL,
  baseName,
  ensureCacheDir,
  fetchJson,
  looksLikeSubtitle,
  MAX_CANDIDATES,
  readCached,
  twoLetter,
} from "@/services/subtitles/auto-fetch-part1";
import { fetchImdbId } from "@/services/tmdb/endpoints";

// Wanted language first, then English, then everything else. Within one
// language a UTF-8 file is preferred, because it never shows broken letters.
export const orderCandidates = (
  subtitles: StremioSubtitle[],
  language: string,
): StremioSubtitle[] => {
  const wanted = twoLetter(language);
  const rank = (sub: StremioSubtitle): number => {
    const lang = twoLetter(sub.lang);
    const langRank = lang === wanted ? 0 : lang === "en" ? 1 : 2;
    const utf8 = /utf-?8/i.test(sub.SubEncoding ?? "") ? 0 : 1;
    return langRank * 10 + utf8;
  };
  return [...subtitles]
    .filter((sub) => Boolean(sub.url))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, MAX_CANDIDATES);
};

export const normalizeImdbId = (value?: string): string | undefined => {
  const trimmed = value?.trim();
  return trimmed?.startsWith("tt") ? trimmed : undefined;
};

/**
 * Looks for a subtitle in the preferred language and returns the local file
 * URI. Returns null when every provider has nothing (or has no IMDb id).
 */
export const inFlight = new Map<string, Promise<AutoSubtitle | null>>();

export const autoFetchSubtitle = async (params: {
  imdbId?: string;
  tmdbId?: number;
  type: "movie" | "tv";
  season?: number;
  episode?: number;
  language?: string;
}): Promise<AutoSubtitle | null> => {
  const { type, season, episode } = params;
  const language = twoLetter(params.language || "en");
  let imdbId = normalizeImdbId(params.imdbId);
  if (!imdbId && params.tmdbId) {
    // A local download or a title opened from the library does not carry the
    // IMDb id, so ask TMDB for it once.
    imdbId = normalizeImdbId(await fetchImdbId(type, params.tmdbId));
  }
  if (!imdbId) return null;

  const name = baseName(imdbId, type, season, episode);
  const cached = readCached(name, language);
  if (cached) return cached;

  // Two screens or two renders can ask for the same subtitle at once (the
  // title loads while the first lookup is still running). They share one
  // download, so neither deletes the file the other is writing.
  const key = `${name}:${language}`;
  const running = inFlight.get(key);
  if (running) return running;

  const idPath =
    type === "movie"
      ? `movie/${imdbId}`
      : `series/${imdbId}:${season ?? 1}:${episode ?? 1}`;

  const tryOnce = async (): Promise<AutoSubtitle | null> => {
    const payload = await fetchJson(`${BASE_URL}/subtitles/${idPath}.json`);
    const subtitles = payload.subtitles ?? [];
    if (subtitles.length === 0) return null;

    const dir = ensureCacheDir();
    for (const choice of orderCandidates(subtitles, language)) {
      const ext = choice.url.toLowerCase().includes(".vtt") ? "vtt" : "srt";
      const target = new File(dir, `${name}.${twoLetter(choice.lang)}.${ext}`);
      try {
        if (target.exists) target.delete();
        await File.downloadFileAsync(choice.url, target);
        if (!looksLikeSubtitle(target)) {
          if (target.exists) target.delete();
          continue;
        }
      } catch {
        if (target.exists) target.delete();
        continue;
      }
      const result: AutoSubtitle = {
        uri: target.uri,
        language: choice.lang,
        provider: "OpenSubtitles",
      };
      new File(dir, `${name}.${language}.json`).write(JSON.stringify(result));
      return result;
    }
    return null;
  };

  let job: Promise<AutoSubtitle | null>;
  job = (async (): Promise<AutoSubtitle | null> => {
    try {
      return await tryOnce();
    } catch {
      // One retry covers a short network drop at the start of playback.
      try {
        await new Promise((resolve) => setTimeout(resolve, 1200));
        return await tryOnce();
      } catch {
        return null;
      }
    }
  })().finally(() => {
    if (inFlight.get(key) === job) inFlight.delete(key);
  });
  inFlight.set(key, job);
  return job;
};

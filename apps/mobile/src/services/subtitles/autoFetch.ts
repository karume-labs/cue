import { Directory, File, Paths } from "expo-file-system";
import { fetchImdbId } from "@/services/tmdb/endpoints";

// Auto-fetch subtitles for whatever is playing. The provider is the public
// OpenSubtitles addon used by Stremio: it needs no API key. It needs an IMDb
// id (TMDB gives us one, and this module looks it up when the screen did not
// load it) and, for shows, the season and episode numbers.
//
// The old version tried only the first result and gave up if its download
// failed, which is why many shows had no subtitle. Now every result in the
// wanted language, then English, then the rest is tried in turn, a damaged
// file is thrown away, and a missing IMDb id is filled in from TMDB.

const BASE_URL = "https://opensubtitles-v3.strem.io";
const CACHE_DIR_NAME = "subtitle-cache";
const REQUEST_TIMEOUT_MS = 8_000;
// A valid subtitle file is always bigger than this and has a timing arrow.
const MIN_SUBTITLE_BYTES = 80;
const MAX_CANDIDATES = 8;

interface StremioSubtitle {
  id: string;
  url: string;
  lang: string;
  SubEncoding?: string;
  subtitleFileName?: string;
  name?: string;
}

export interface AutoSubtitle {
  uri: string;
  language: string;
  provider: string;
}

const twoLetter = (language: string) => language.toLowerCase().slice(0, 2);

const cacheDir = (): Directory => new Directory(Paths.cache, CACHE_DIR_NAME);

const ensureCacheDir = (): Directory => {
  const dir = cacheDir();
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
};

const baseName = (
  imdbId: string,
  type: "movie" | "tv",
  season?: number,
  episode?: number,
): string => {
  if (type === "movie") return `movie-${imdbId}`;
  return `tv-${imdbId}-s${season ?? 1}e${episode ?? 1}`;
};

/** Size of the folder on disk, for the storage screen. */
export const getSubtitleCacheBytes = (): number => {
  try {
    const dir = cacheDir();
    if (!dir.exists) return 0;
    return dir
      .list()
      .reduce(
        (sum, entry) => (entry instanceof File ? sum + (entry.size ?? 0) : sum),
        0,
      );
  } catch {
    return 0;
  }
};

/** Drops every cached pick and file; the next play fetches them again. */
export const clearSubtitleCache = (): void => {
  try {
    const dir = cacheDir();
    if (!dir.exists) return;
    for (const entry of dir.list()) {
      if (entry instanceof File) entry.delete();
      else (entry as Directory).delete();
    }
  } catch (error) {
    console.warn("[subtitles] cache clear failed", error);
  }
};

const fetchJson = async (
  url: string,
): Promise<{ subtitles?: StremioSubtitle[] }> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: { accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`subtitles HTTP ${response.status}`);
    return (await response.json()) as { subtitles?: StremioSubtitle[] };
  } finally {
    clearTimeout(timer);
  }
};

// Reads the cached pick for this title, if the file is still on disk.
const readCached = (name: string, language: string): AutoSubtitle | null => {
  try {
    const index = new File(cacheDir(), `${name}.${language}.json`);
    if (!index.exists) return null;
    const cached = JSON.parse(index.textSync()) as AutoSubtitle;
    return new File(cached.uri).exists ? cached : null;
  } catch {
    return null;
  }
};

// Wanted language first, then English, then everything else. Within one
// language a UTF-8 file is preferred, because it never shows broken letters.
const orderCandidates = (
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

const looksLikeSubtitle = (file: File): boolean => {
  try {
    if (!file.exists || (file.size ?? 0) < MIN_SUBTITLE_BYTES) return false;
    const head = file.textSync().slice(0, 2000);
    return head.includes("-->");
  } catch {
    return false;
  }
};

const normalizeImdbId = (value?: string): string | undefined => {
  const trimmed = value?.trim();
  return trimmed?.startsWith("tt") ? trimmed : undefined;
};

/**
 * Looks for a subtitle in the preferred language and returns the local file
 * URI. Returns null when every provider has nothing (or has no IMDb id).
 */
const inFlight = new Map<string, Promise<AutoSubtitle | null>>();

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

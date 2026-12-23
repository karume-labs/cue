import { Directory, File, Paths } from "expo-file-system";

// Auto-fetch subtitles for whatever is playing. The provider is the public
// OpenSubtitles addon used by Stremio: it needs no API key, but it needs an
// IMDb id (TMDB gives us one) and, for shows, the season and episode numbers.
// The downloaded file is cached on disk, so a second play is offline.
//
// Fallback chain: wanted language, then English, then the first result.

const BASE_URL = "https://opensubtitles-v3.strem.io";
const CACHE_DIR_NAME = "subtitle-cache";
const REQUEST_TIMEOUT_MS = 8_000;

interface StremioSubtitle {
  id: string;
  url: string;
  lang: string;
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

const pickSubtitle = (
  subtitles: StremioSubtitle[],
  language: string,
): StremioSubtitle | undefined => {
  const wanted = twoLetter(language);
  return (
    subtitles.find((sub) => twoLetter(sub.lang) === wanted) ??
    subtitles.find((sub) => twoLetter(sub.lang) === "en") ??
    subtitles[0]
  );
};

/**
 * Looks for a subtitle in the preferred language and returns the local file
 * URI. Returns null when the provider has nothing (or has no IMDb id).
 */
export const autoFetchSubtitle = async (params: {
  imdbId?: string;
  type: "movie" | "tv";
  season?: number;
  episode?: number;
  language?: string;
}): Promise<AutoSubtitle | null> => {
  const { imdbId, type, season, episode } = params;
  const language = twoLetter(params.language || "en");
  if (!imdbId) return null;

  const name = baseName(imdbId, type, season, episode);
  const cached = readCached(name, language);
  if (cached) return cached;

  const idPath =
    type === "movie"
      ? `movie/${imdbId}`
      : `series/${imdbId}:${season ?? 1}:${episode ?? 1}`;

  try {
    const payload = await fetchJson(`${BASE_URL}/subtitles/${idPath}.json`);
    const subtitles = payload.subtitles ?? [];
    if (subtitles.length === 0) return null;

    const choice = pickSubtitle(subtitles, language);
    if (!choice?.url) return null;

    const dir = ensureCacheDir();
    const ext = choice.url.endsWith(".srt") ? "srt" : "vtt";
    const target = new File(dir, `${name}.${twoLetter(choice.lang)}.${ext}`);
    if (target.exists) target.delete();
    await File.downloadFileAsync(choice.url, target);

    const result: AutoSubtitle = {
      uri: target.uri,
      language: choice.lang,
      provider: "OpenSubtitles",
    };
    new File(dir, `${name}.${language}.json`).write(JSON.stringify(result));
    return result;
  } catch (error) {
    console.info(`[subtitles] auto-fetch failed: ${String(error)}`);
    return null;
  }
};

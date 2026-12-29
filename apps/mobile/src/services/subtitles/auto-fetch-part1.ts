import { Directory, File, Paths } from "expo-file-system";

export const BASE_URL = "https://opensubtitles-v3.strem.io";

export const CACHE_DIR_NAME = "subtitle-cache";

export const REQUEST_TIMEOUT_MS = 8_000;

// A valid subtitle file is always bigger than this and has a timing arrow.
export const MIN_SUBTITLE_BYTES = 80;

export const MAX_CANDIDATES = 8;

export interface StremioSubtitle {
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

export const twoLetter = (language: string) =>
  language.toLowerCase().slice(0, 2);

export const cacheDir = (): Directory =>
  new Directory(Paths.cache, CACHE_DIR_NAME);

export const ensureCacheDir = (): Directory => {
  const dir = cacheDir();
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
};

export const baseName = (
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

export const fetchJson = async (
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
export const readCached = (
  name: string,
  language: string,
): AutoSubtitle | null => {
  try {
    const index = new File(cacheDir(), `${name}.${language}.json`);
    if (!index.exists) return null;
    const cached = JSON.parse(index.textSync()) as AutoSubtitle;
    return new File(cached.uri).exists ? cached : null;
  } catch {
    return null;
  }
};

export const looksLikeSubtitle = (file: File): boolean => {
  try {
    if (!file.exists || (file.size ?? 0) < MIN_SUBTITLE_BYTES) return false;
    const head = file.textSync().slice(0, 2000);
    return head.includes("-->");
  } catch {
    return false;
  }
};

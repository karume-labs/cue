import { Directory, File, Paths } from "expo-file-system";

// The Cues live in their own folder inside the TMDB cache folder so they can
// be protected from "Clear cache" and evicted never. One JSON file per Cue:
// `cues/tv-60625.json`.

const PARENT_DIR = "tmdb-cache";
const CUES_DIR = "cues";

const dir = (): Directory =>
  new Directory(new Directory(Paths.cache, PARENT_DIR), CUES_DIR);

export const cueCacheKey = (type: string, tmdbId: number) =>
  `${type}-${tmdbId}`;

const fileFor = (key: string): File => new File(dir(), `${key}.json`);

interface CueEntry {
  savedAt: number;
  data: unknown;
}

export const readCue = <T>(key: string): T | null => {
  try {
    const file = fileFor(key);
    if (!file.exists) return null;
    const entry = JSON.parse(file.textSync()) as CueEntry;
    const data = entry.data as { title?: unknown } | null;
    // Files written by an older build hold the raw TMDB payload (a TV show has
    // `name`, not `title`). Drop those so the preload writes the mapped movie
    // and no screen prints a field that is not there.
    if (!data || typeof data.title !== "string") {
      file.delete();
      return null;
    }
    return data as T;
  } catch {
    return null;
  }
};

export const hasCue = (key: string): boolean => {
  try {
    return fileFor(key).exists;
  } catch {
    return false;
  }
};

export const writeCue = (key: string, data: unknown): void => {
  try {
    const folder = dir();
    if (!folder.exists)
      folder.create({ intermediates: true, idempotent: true });
    const entry: CueEntry = { savedAt: Date.now(), data };
    fileFor(key).write(JSON.stringify(entry));
  } catch (error) {
    console.warn("[cues] cache write failed", error);
  }
};

export const cueCacheBytes = (): number => {
  try {
    const folder = dir();
    if (!folder.exists) return 0;
    return folder
      .list()
      .reduce(
        (sum, item) => sum + (item instanceof File ? (item.size ?? 0) : 0),
        0,
      );
  } catch {
    return 0;
  }
};

export const cueCacheCount = (): number => {
  try {
    const folder = dir();
    if (!folder.exists) return 0;
    return folder.list().filter((item) => item instanceof File).length;
  } catch {
    return 0;
  }
};

export const clearCueCache = (): void => {
  try {
    const folder = dir();
    if (folder.exists) folder.delete();
  } catch (error) {
    console.warn("[cues] cache clear failed", error);
  }
};

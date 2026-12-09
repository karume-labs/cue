import { Directory, File, Paths } from "expo-file-system";

// The curated picks live in their own folder inside the TMDB cache folder so
// they can be protected from "Clear cache" and evicted never. One JSON file
// per pick: `curated/tv-60625.json`.

const PARENT_DIR = "tmdb-cache";
const CURATED_DIR = "curated";

const dir = (): Directory =>
  new Directory(new Directory(Paths.cache, PARENT_DIR), CURATED_DIR);

export const curatedKey = (type: string, tmdbId: number) => `${type}-${tmdbId}`;

const fileFor = (key: string): File => new File(dir(), `${key}.json`);

interface CuratedEntry {
  savedAt: number;
  data: unknown;
}

export const readCurated = <T>(key: string): T | null => {
  try {
    const file = fileFor(key);
    if (!file.exists) return null;
    const entry = JSON.parse(file.textSync()) as CuratedEntry;
    return (entry.data as T) ?? null;
  } catch {
    return null;
  }
};

export const hasCurated = (key: string): boolean => {
  try {
    return fileFor(key).exists;
  } catch {
    return false;
  }
};

export const writeCurated = (key: string, data: unknown): void => {
  try {
    const folder = dir();
    if (!folder.exists)
      folder.create({ intermediates: true, idempotent: true });
    const entry: CuratedEntry = { savedAt: Date.now(), data };
    fileFor(key).write(JSON.stringify(entry));
  } catch (error) {
    console.warn("[curated] cache write failed", error);
  }
};

export const curatedBytes = (): number => {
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

export const curatedCount = (): number => {
  try {
    const folder = dir();
    if (!folder.exists) return 0;
    return folder.list().filter((item) => item instanceof File).length;
  } catch {
    return 0;
  }
};

export const clearCurated = (): void => {
  try {
    const folder = dir();
    if (folder.exists) folder.delete();
  } catch (error) {
    console.warn("[curated] cache clear failed", error);
  }
};

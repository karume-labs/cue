import { File } from "expo-file-system";
import type { TitleDoc } from "@/features/advanced-search/index/docs";
import { modelDir } from "@/features/advanced-search/model/paths";
import type { Movie } from "@/types/movie";

// The index stores vectors, not titles. This small catalogue keeps the title
// beside each vector so a semantic hit can be shown as a card, even for a title
// the user never opened. It is written by the indexer and read by search.

const FILE = "catalog.json";

const catalogFile = (): File => new File(modelDir(), FILE);

export const saveCatalog = (docs: TitleDoc[]): void => {
  try {
    const rows: Record<string, Movie> = {};
    for (const doc of docs) rows[doc.id] = doc.movie;
    catalogFile().write(JSON.stringify(rows));
  } catch (error) {
    console.warn("[advanced-search] catalogue write failed", error);
  }
};

export const readCatalog = (): Map<string, Movie> => {
  try {
    const file = catalogFile();
    if (!file.exists) return new Map();
    const parsed = JSON.parse(file.textSync()) as Record<string, Movie>;
    return new Map(Object.entries(parsed));
  } catch (error) {
    console.warn("[advanced-search] catalogue read failed", error);
    return new Map();
  }
};

export const deleteCatalog = (): void => {
  try {
    const file = catalogFile();
    if (file.exists) file.delete();
  } catch {
    // Already gone.
  }
};

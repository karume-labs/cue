import { Directory, File, Paths } from "expo-file-system";
import {
  MODEL_FILES,
  type ModelFileName,
} from "@/features/advanced-search/model/manifest";

// Where the model and its index live. Both sit in the app's own folder, not in
// the cache folder, so "Clear cache" in Settings never deletes them.

const FOLDER = "advanced-search";

export const modelDir = (): Directory => new Directory(Paths.document, FOLDER);

export const ensureModelDir = (): Directory => {
  const dir = modelDir();
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
};

export const modelFile = (name: ModelFileName): File =>
  new File(modelDir(), name);

export const partialFile = (name: ModelFileName): File =>
  new File(modelDir(), `${name}.part`);

export const vectorFile = (): File => new File(modelDir(), "vectors.bin");

export const vectorMetaFile = (): File => new File(modelDir(), "vectors.json");

/** True when every model file is on disk and not empty. */
export const modelPresent = (): boolean =>
  MODEL_FILES.every((name) => {
    const file = modelFile(name);
    return file.exists && (file.size ?? 0) > 0;
  });

/** Bytes already written to partial files, for a resumed download. */
export const partialBytes = (): number =>
  MODEL_FILES.reduce((sum, name) => {
    const file = partialFile(name);
    return sum + (file.exists ? (file.size ?? 0) : 0);
  }, 0);

/** Deletes the model, the partial files and the vectors. */
export const deleteModelFiles = (): number => {
  let freed = 0;
  for (const name of MODEL_FILES) {
    for (const file of [modelFile(name), partialFile(name)]) {
      try {
        if (file.exists) {
          freed += file.size ?? 0;
          file.delete();
        }
      } catch (error) {
        console.warn("[advanced-search] could not delete", name, error);
      }
    }
  }
  for (const file of [vectorFile(), vectorMetaFile()]) {
    try {
      if (file.exists) {
        freed += file.size ?? 0;
        file.delete();
      }
    } catch (error) {
      console.warn("[advanced-search] could not delete index", error);
    }
  }
  return freed;
};

/** Bytes the model and the index take on disk right now. */
export const modelBytesOnDisk = (): number => {
  let total = 0;
  for (const name of MODEL_FILES) {
    const file = modelFile(name);
    if (file.exists) total += file.size ?? 0;
  }
  for (const file of [vectorFile(), vectorMetaFile()]) {
    if (file.exists) total += file.size ?? 0;
  }
  return total;
};

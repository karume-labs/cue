import type { File } from "expo-file-system";
import {
  VectorIndexImpl,
  type VectorPersistence,
} from "@/features/advanced-search/index/vector-index";
import {
  MODEL_DIMENSIONS,
  MODEL_ID,
  MODEL_VERSION,
} from "@/features/advanced-search/model/manifest";
import {
  vectorFile,
  vectorMetaFile,
} from "@/features/advanced-search/model/paths";

// The index on disk, in the app's own folder, outside the cache, so "Clear
// cache" never deletes it. This file is the only one that touches the file
// system; the index itself is plain arithmetic.

interface Meta {
  modelId: string;
  modelVersion: string;
  dims: number;
  ids: string[];
}

const filePersistence: VectorPersistence = {
  load: () => {
    const metaFile = vectorMetaFile();
    const dataFile = vectorFile();
    if (!metaFile.exists || !dataFile.exists) return null;
    const meta = JSON.parse(metaFile.textSync()) as Meta;
    // A model change makes every old vector meaningless.
    if (meta.modelId !== MODEL_ID || meta.modelVersion !== MODEL_VERSION) {
      return null;
    }
    const bytes = dataFile.bytesSync();
    const copy = new Uint8Array(bytes.length);
    copy.set(bytes);
    const data = new Float32Array(copy.buffer);
    if (data.length !== meta.ids.length * meta.dims) return null;
    return { ids: meta.ids, data };
  },
  save: (ids, data) => {
    const meta: Meta = {
      modelId: MODEL_ID,
      modelVersion: MODEL_VERSION,
      dims: MODEL_DIMENSIONS,
      ids,
    };
    vectorMetaFile().write(JSON.stringify(meta));
    const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    vectorFile().write(bytes);
  },
  clear: () => {
    for (const file of [vectorMetaFile(), vectorFile()]) {
      try {
        if (file.exists) file.delete();
      } catch {
        // Already gone.
      }
    }
  },
};

let shared: VectorIndexImpl | null = null;

/** The one index the app uses. Loaded once, saved on demand. */
export const openVectorIndex = (): VectorIndexImpl => {
  if (!shared) shared = new VectorIndexImpl(filePersistence);
  return shared;
};

/** Drops the in-memory copy, so the next call reads the file again. */
export const closeVectorIndex = (): void => {
  shared?.save();
  shared = null;
};

/** True when the index files exist. */
export const indexFileExists = (): boolean => {
  try {
    return vectorMetaFile().exists && vectorFile().exists;
  } catch {
    return false;
  }
};

/** Bytes the index takes on disk. */
export const indexBytes = (): number => {
  try {
    const meta = vectorMetaFile();
    const data = vectorFile();
    return (
      (meta.exists ? (meta.size ?? 0) : 0) +
      (data.exists ? (data.size ?? 0) : 0)
    );
  } catch {
    return 0;
  }
};

/** Reads the ids in the saved index without loading the vectors. */
export const savedIndexIds = (): string[] => {
  try {
    const meta = vectorMetaFile();
    if (!meta.exists) return [];
    const parsed = JSON.parse(meta.textSync()) as Meta;
    return parsed.modelId === MODEL_ID && parsed.modelVersion === MODEL_VERSION
      ? parsed.ids
      : [];
  } catch {
    return [];
  }
};

export const deleteIndexFiles = (): void => {
  for (const file of [vectorMetaFile(), vectorFile()] as File[]) {
    try {
      if (file.exists) file.delete();
    } catch {
      // Already gone.
    }
  }
};

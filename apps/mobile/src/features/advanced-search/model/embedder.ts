import { useAdvancedSearchStore } from "../state";
import { MODEL_ID } from "./manifest";
import { modelFile } from "./paths";

// The model runner, behind one small interface. Everything above this file
// asks for a vector and never knows which engine made it, so a build without
// the native module, a missing file or a failed load all end in the same place:
// no vector, and keyword search carries on.

export interface Embedder {
  embed(text: string): Promise<Float32Array>;
  unload: () => Promise<void>;
}

let current: Embedder | null = null;
let loading: Promise<Embedder | null> | null = null;

/**
 * A file that was just moved into place can still be missing from the native
 * side for a moment. One short retry covers it.
 */
// biome-ignore lint/suspicious/noExplicitAny: optional native module
const loadWithRetry = async (mod: any, config: unknown): Promise<any> => {
  try {
    return await mod.createTextEmbedder(config);
  } catch (error) {
    console.warn("[advanced-search] first load failed, retrying", error);
    await new Promise((resolve) => setTimeout(resolve, 400));
    return await mod.createTextEmbedder(config);
  }
};

const create = async (): Promise<Embedder | null> => {
  try {
    const model = modelFile("model.pte");
    const tokenizer = modelFile("tokenizer.json");
    if (!model.exists || !tokenizer.exists) {
      console.info("[advanced-search] model files are not on disk");
      return null;
    }
    // biome-ignore lint/suspicious/noExplicitAny: optional native module
    const mod: any = require("react-native-executorch");
    // Local paths: the download manager already fetched the files, so the
    // runner never reaches the network.
    // The native loader opens the path as a file, so it must not carry the
    // `file://` scheme: with the scheme it reports a missing file.
    const config = {
      modelPath: model.uri.replace(/^file:\/\//, ""),
      tokenizerPath: tokenizer.uri.replace(/^file:\/\//, ""),
    };
    console.info("[advanced-search] loading model from disk");

    // 0.10.x exposes a task runner; older builds exposed a module class. Both
    // are supported so the feature survives a library bump.
    if (typeof mod.createTextEmbedder === "function") {
      const runner = await loadWithRetry(mod, config);
      console.info("[advanced-search] model loaded");
      return {
        embed: async (text: string) => runner.embed(text),
        unload: async () => {
          try {
            runner.dispose();
          } catch (error) {
            console.warn("[advanced-search] unload failed", error);
          }
        },
      };
    }

    const instance = await mod.TextEmbeddingsModule.fromModelName({
      modelName: MODEL_ID,
      modelSource: config.modelPath,
      tokenizerSource: config.tokenizerPath,
    });
    console.info("[advanced-search] model loaded");
    return {
      embed: async (text: string) => {
        const vector = await instance.forward(text);
        return vector instanceof Float32Array
          ? vector
          : new Float32Array(vector as ArrayLike<number>);
      },
      unload: async () => {
        try {
          await instance.delete?.();
        } catch (error) {
          console.warn("[advanced-search] unload failed", error);
        }
      },
    };
  } catch (error) {
    console.warn("[advanced-search] model could not load", error);
    return null;
  }
};

/**
 * Loads the model once. A failure marks the session as broken so every search
 * bar stops asking, and Settings can offer a rebuild or a re-download.
 */
export const loadEmbedder = (): Promise<Embedder | null> => {
  if (current) return Promise.resolve(current);
  if (loading) return loading;
  loading = create().then((embedder) => {
    loading = null;
    current = embedder;
    if (!embedder) useAdvancedSearchStore.getState().setSessionBroken(true);
    return embedder;
  });
  return loading;
};

export const getEmbedder = (): Embedder | null => current;

export const unloadEmbedder = async (): Promise<void> => {
  const embedder = current;
  current = null;
  loading = null;
  await embedder?.unload();
};

/** One vector, or null when the model is not available. Never throws. */
export const embedText = async (text: string): Promise<Float32Array | null> => {
  const embedder = await loadEmbedder();
  if (!embedder) return null;
  try {
    return await embedder.embed(text);
  } catch (error) {
    console.warn("[advanced-search] embed failed", error);
    useAdvancedSearchStore.getState().setSessionBroken(true);
    return null;
  }
};

/** Cosine similarity of two vectors of the same length. */
export const cosine = (a: Float32Array, b: Float32Array): number => {
  const length = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
};

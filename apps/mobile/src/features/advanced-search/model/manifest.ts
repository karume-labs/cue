// What the model is, where it comes from, and how big it really is.
//
// The URLs come from the model runner itself, so a version bump in the library
// moves the download with it. Nothing here is a guess: the size shown to the
// user is measured with a HEAD request before the download starts.

export const MODEL_ID = "all-MiniLM-L6-v2";
export const MODEL_VERSION = "1";
export const MODEL_DIMENSIONS = 384;
/** The two files that make a working model. */
export const MODEL_FILES = ["model.pte", "tokenizer.json"] as const;
export type ModelFileName = (typeof MODEL_FILES)[number];

export interface ModelSource {
  modelUrl: string;
  tokenizerUrl: string;
}

interface RawModel {
  modelSource?: string;
  modelPath?: string;
  tokenizerSource?: string;
  tokenizerPath?: string;
}

/**
 * The model the runner ships. Read lazily: importing the native module at the
 * top of a file would crash a build that does not have it, and the feature must
 * degrade to keyword search instead.
 */
export const modelSource = (): ModelSource | null => {
  try {
    // biome-ignore lint/suspicious/noExplicitAny: the module is optional at runtime
    const mod: any = require("react-native-executorch");
    // 0.10.x names the shelf `textEmbeddings`; older builds used
    // `text_embedding`. Both are read so a version bump cannot break the
    // download screen.
    const raw: RawModel =
      mod.models?.textEmbeddings?.ALL_MINILM_L6_V2?.DEFAULT ??
      mod.models?.text_embedding?.all_minilm_l6_v2?.();
    if (!raw) return null;
    const modelUrl = raw.modelPath ?? raw.modelSource;
    const tokenizerUrl = raw.tokenizerPath ?? raw.tokenizerSource;
    if (!modelUrl || !tokenizerUrl) return null;
    return { modelUrl, tokenizerUrl };
  } catch (error) {
    console.warn("[advanced-search] model source unavailable", error);
    return null;
  }
};

const contentLength = async (url: string): Promise<number> => {
  try {
    const response = await fetch(url, { method: "HEAD" });
    const value = Number(response.headers.get("content-length") ?? 0);
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
};

/**
 * The exact size of the download, in bytes. 0 when the network cannot answer,
 * in which case the screens say "about 25 MB" instead of a wrong number.
 */
export const measureModelBytes = async (): Promise<number> => {
  const source = modelSource();
  if (!source) return 0;
  const [model, tokenizer] = await Promise.all([
    contentLength(source.modelUrl),
    contentLength(source.tokenizerUrl),
  ]);
  return model + tokenizer;
};

/** A size a person can read. */
export const formatModelSize = (bytes: number): string => {
  if (bytes <= 0) return "about 25 MB";
  const mb = bytes / (1024 * 1024);
  return `${mb >= 10 ? Math.round(mb) : mb.toFixed(1)} MB`;
};

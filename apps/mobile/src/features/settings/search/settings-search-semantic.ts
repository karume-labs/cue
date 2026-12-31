import { cosine, embedText } from "@/features/advanced-search/model/embedder";
import { MODEL_VERSION } from "@/features/advanced-search/model/manifest";
import type { ScoredId } from "@/features/advanced-search/ranking";
import { SETTINGS_MIN_SEMANTIC } from "@/features/settings/search/settings-search";
import {
  SETTINGS_SEARCH_DOCS,
  settingsDocText,
} from "@/features/settings/search/settings-search-docs";

// Embeddings for the small Settings catalogue are kept in memory, not in the
// media vector index. One queue runs all model work in order, so a quick second
// keystroke never runs two embeddings on the phone at the same time.
interface DocVector {
  id: string;
  vector: Float32Array;
}

let cachedVersion = "";
let cachedVectors: DocVector[] | null = null;
let queue: Promise<ScoredId[]> = Promise.resolve([]);

const enqueue = (task: () => Promise<ScoredId[]>): Promise<ScoredId[]> => {
  const next = queue.then(task, task);
  queue = next.then(
    () => [],
    () => [],
  );
  return next;
};

const loadDocVectors = async (): Promise<DocVector[]> => {
  if (cachedVectors && cachedVersion === MODEL_VERSION) return cachedVectors;
  const vectors: DocVector[] = [];
  for (const doc of SETTINGS_SEARCH_DOCS) {
    const vector = await embedText(settingsDocText(doc));
    if (!vector) return vectors;
    vectors.push({ id: doc.id, vector });
  }
  cachedVectors = vectors;
  cachedVersion = MODEL_VERSION;
  return vectors;
};

const scoreVectors = (
  queryVector: Float32Array,
  vectors: DocVector[],
): ScoredId[] =>
  vectors
    .map(({ id, vector }) => ({ id, score: cosine(queryVector, vector) }))
    .filter((row) => row.score >= SETTINGS_MIN_SEMANTIC)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, 12);

export const settingsSemanticRank = (query: string): Promise<ScoredId[]> =>
  enqueue(async () => {
    const queryVector = await embedText(query);
    if (!queryVector) return [];
    const vectors = await loadDocVectors();
    return scoreVectors(queryVector, vectors);
  });

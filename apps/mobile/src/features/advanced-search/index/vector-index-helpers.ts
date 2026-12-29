export interface VectorHit {
  id: string;
  score: number;
}

export interface VectorIndex {
  readonly size: number;
  has: (id: string) => boolean;
  upsert: (id: string, vector: Float32Array) => void;
  remove: (id: string) => void;
  search: (
    vector: Float32Array,
    limit?: number,
    minScore?: number,
  ) => VectorHit[];
  ids: () => string[];
  save: () => void;
  clear: () => void;
}

export const cosine = (
  a: Float32Array,
  b: Float32Array,
  dims: number,
): number => {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < dims; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
};

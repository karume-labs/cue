import { MODEL_DIMENSIONS } from "../model/manifest";

// The vector layer, behind one interface so the backend can be swapped without
// touching search. This build keeps the vectors in one Float32Array and writes
// them to a file: no native database, no extension to build, and a cosine scan
// over a few thousand titles takes a few milliseconds.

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

export interface VectorPersistence {
  load: () => { ids: string[]; data: Float32Array } | null;
  save: (ids: string[], data: Float32Array) => void;
  clear: () => void;
}

const cosine = (a: Float32Array, b: Float32Array, dims: number): number => {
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

export class VectorIndexImpl implements VectorIndex {
  private idList: string[] = [];
  private data: Float32Array<ArrayBufferLike> = new Float32Array(0);
  private positions = new Map<string, number>();
  private dims = MODEL_DIMENSIONS;
  private dirty = false;

  constructor(private readonly persistence?: VectorPersistence) {
    this.load();
  }

  get size(): number {
    return this.idList.length;
  }

  private load(): void {
    if (!this.persistence) return;
    try {
      const stored = this.persistence.load();
      if (!stored) return;
      this.idList = stored.ids;
      this.data = stored.data;
      this.dims = this.idList.length
        ? Math.round(this.data.length / this.idList.length)
        : MODEL_DIMENSIONS;
      this.positions = new Map(this.idList.map((id, index) => [id, index]));
    } catch (error) {
      console.warn("[advanced-search] index load failed", error);
      this.idList = [];
      this.data = new Float32Array(0);
      this.positions.clear();
    }
  }

  has(id: string): boolean {
    return this.positions.has(id);
  }

  ids(): string[] {
    return [...this.idList];
  }

  upsert(id: string, vector: Float32Array): void {
    const existing = this.positions.get(id);
    if (existing !== undefined) {
      this.data.set(vector.subarray(0, this.dims), existing * this.dims);
      this.dirty = true;
      return;
    }
    const next = new Float32Array(this.data.length + this.dims);
    next.set(this.data);
    next.set(vector.subarray(0, this.dims), this.data.length);
    this.data = next;
    this.positions.set(id, this.idList.length);
    this.idList.push(id);
    this.dirty = true;
  }

  remove(id: string): void {
    const position = this.positions.get(id);
    if (position === undefined) return;
    const nextIds = this.idList.filter((candidate) => candidate !== id);
    const nextData = new Float32Array(nextIds.length * this.dims);
    let write = 0;
    for (let index = 0; index < this.idList.length; index++) {
      if (index === position) continue;
      nextData.set(
        this.data.subarray(index * this.dims, (index + 1) * this.dims),
        write,
      );
      write += this.dims;
    }
    this.idList = nextIds;
    this.data = nextData;
    this.positions = new Map(
      nextIds.map((candidate, index) => [candidate, index]),
    );
    this.dirty = true;
  }

  search(vector: Float32Array, limit = 20, minScore = 0): VectorHit[] {
    const hits: VectorHit[] = [];
    for (let index = 0; index < this.idList.length; index++) {
      const slice = this.data.subarray(
        index * this.dims,
        (index + 1) * this.dims,
      );
      const score = cosine(vector, slice, this.dims);
      if (score >= minScore) hits.push({ id: this.idList[index], score });
    }
    return hits.sort((a, b) => b.score - a.score).slice(0, limit);
  }

  save(): void {
    if (!this.persistence || !this.dirty) return;
    try {
      this.persistence.save(this.idList, this.data);
      this.dirty = false;
    } catch (error) {
      console.warn("[advanced-search] index save failed", error);
    }
  }

  clear(): void {
    this.idList = [];
    this.data = new Float32Array(0);
    this.positions.clear();
    this.dirty = false;
    try {
      this.persistence?.clear();
    } catch (error) {
      console.warn("[advanced-search] index clear failed", error);
    }
  }
}

/** A fresh index with no file behind it, for tests. */
export const createMemoryIndex = (): VectorIndexImpl => new VectorIndexImpl();

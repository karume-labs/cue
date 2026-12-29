import { describe, expect, test } from "bun:test";
import {
  createMemoryIndex,
  VectorIndexImpl,
} from "@/features/advanced-search/index/vector-index";
import { MODEL_DIMENSIONS } from "@/features/advanced-search/model/manifest";

const vector = (seed: number): Float32Array => {
  const out = new Float32Array(MODEL_DIMENSIONS);
  out[seed] = 1;
  return out;
};

describe("VectorIndex", () => {
  test("upsert adds, and a second upsert replaces", () => {
    const index = createMemoryIndex();
    index.upsert("a", vector(0));
    index.upsert("a", vector(1));
    expect(index.size).toBe(1);
    const hit = index.search(vector(1), 1)[0];
    expect(hit.id).toBe("a");
    expect(hit.score).toBeCloseTo(1, 5);
  });

  test("search orders by cosine", () => {
    const index = createMemoryIndex();
    index.upsert("close", vector(3));
    index.upsert("far", vector(9));
    const hits = index.search(vector(3), 2);
    expect(hits[0].id).toBe("close");
    expect(hits[0].score).toBeGreaterThan(hits[1].score);
  });

  test("remove drops the vector and the id", () => {
    const index = createMemoryIndex();
    index.upsert("a", vector(0));
    index.upsert("b", vector(1));
    index.remove("a");
    expect(index.ids()).toEqual(["b"]);
    expect(index.has("a")).toBe(false);
  });

  test("a minimum score filters the noise", () => {
    const index = createMemoryIndex();
    index.upsert("a", vector(0));
    expect(index.search(vector(5), 5, 0.5)).toHaveLength(0);
  });

  test("save then load keeps the vectors", () => {
    let saved: { ids: string[]; data: Float32Array } | null = null;
    const persistence = {
      load: () => saved,
      save: (ids: string[], data: Float32Array) => {
        saved = { ids, data };
      },
      clear: () => {
        saved = null;
      },
    };
    const first = new VectorIndexImpl(persistence);
    first.upsert("a", vector(2));
    first.save();
    const second = new VectorIndexImpl(persistence);
    expect(second.size).toBe(1);
    expect(second.search(vector(2), 1)[0].id).toBe("a");
  });
});

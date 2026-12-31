import { openVectorIndex } from "@/features/advanced-search/index/vector-store";
import { embedText } from "@/features/advanced-search/model/embedder";
import {
  isDescriptiveQuery,
  isNeutralQuery,
  likeTarget,
} from "@/features/advanced-search/query";
import {
  fuseRanked,
  type RankedId,
  type ScoredId,
} from "@/features/advanced-search/ranking";
import { normalizeQuery, scoreTitle } from "@/features/search/engine";
import type { Movie } from "@/types/movie";

export interface SearchDoc {
  id: string;
  /** The card to show, when this document is a title. Notes have none. */
  movie?: Movie;
  /** Every name the title answers to: title, English title, aliases. */
  names: string[];
  /** Free text: a moment's note, a description. Matched by word, not by name. */
  text?: string;
}

export const keywordRank = (
  docs: SearchDoc[],
  query: string,
): { exact: string[]; keyword: ScoredId[] } => {
  const q = normalizeQuery(query);
  if (!q) return { exact: [], keyword: [] };
  const exact: { id: string; order: number }[] = [];
  const keyword: ScoredId[] = [];
  const queryWords = q.split(" ").filter(Boolean);
  for (const doc of docs) {
    let best = 0;
    let isExact = false;
    for (const name of doc.names) {
      const score = scoreTitle(name, q);
      if (score > best) best = score;
      if (normalizeQuery(name) === q) isExact = true;
    }
    // Free text (a note) matches by word, and never counts as an exact name.
    if (doc.text) {
      const text = normalizeQuery(doc.text);
      let hits = 0;
      for (const word of queryWords) {
        if (text.includes(word)) hits += 1;
      }
      if (hits > 0) best = Math.max(best, 10 + hits);
    }
    if (isExact) exact.push({ id: doc.id, order: best });
    if (best > 0) keyword.push({ id: doc.id, score: best });
  }
  exact.sort((a, b) => b.order - a.order);
  keyword.sort((a, b) => b.score - a.score);
  return { exact: exact.map((row) => row.id), keyword };
};

export const average = (a: Float32Array, b: Float32Array): Float32Array => {
  const out = new Float32Array(Math.min(a.length, b.length));
  for (let i = 0; i < out.length; i++) out[i] = (a[i] + b[i]) / 2;
  return out;
};

export const semanticRank = async (
  query: string,
  allowed?: Set<string>,
): Promise<ScoredId[]> => {
  const vector = await embedText(query);
  if (!vector) return [];
  let queryVector = vector;
  const target = likeTarget(query);
  if (target) {
    const targetVector = await embedText(target);
    if (targetVector) queryVector = average(vector, targetVector);
  }
  const hits = openVectorIndex().search(queryVector, 40, 0);
  return hits
    .filter((hit) => !allowed || allowed.has(hit.id))
    .map((hit) => ({ id: hit.id, score: hit.score }));
};

export interface RankOptions {
  query: string;
  docs: SearchDoc[];
  hidden?: Set<string>;
  boosts?: Map<string, number>;
  limit?: number;
}

export const rankAdvanced = async ({
  query,
  docs,
  hidden,
  boosts,
  limit = 24,
}: RankOptions): Promise<{ ids: string[]; semantic: boolean }> => {
  if (!normalizeQuery(query)) return { ids: [], semantic: false };
  const { exact, keyword } = keywordRank(docs, query);

  // A query of neutral words ("episode", "actor", "category") is answered by
  // the keyword engine alone: the model has nothing to say about the app's own
  // vocabulary, and guessing there is how a search starts to feel wrong.
  const canUseModel = isDescriptiveQuery(query) && !isNeutralQuery(query);
  const semantic = canUseModel
    ? await semanticRank(query, new Set(docs.map((doc) => doc.id)))
    : [];

  const ranked: RankedId[] = fuseRanked({
    exact,
    keyword,
    semantic,
    boosts,
    hidden,
  });
  return {
    ids: ranked.slice(0, limit).map((row) => row.id),
    semantic: semantic.length > 0,
  };
};

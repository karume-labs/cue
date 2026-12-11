// Hybrid ranking: exact names first, then a fusion of keyword and semantic
// results, then the small nudges that make the list feel like the app knows the
// user. Pure functions only, so the whole order can be tested without a device.

export interface ScoredId {
  id: string;
  score: number;
}

export interface FuseInput {
  /** Ids whose title or alias matches the query exactly, best first. */
  exact: string[];
  /** Keyword matches, best first. */
  keyword: ScoredId[];
  /** Cosine matches, best first. Empty when the model is not ready. */
  semantic: ScoredId[];
  /** Added to the fused score: a Cue, a bookmark, a finished title. */
  boosts?: Map<string, number>;
  /** Titles the user hid. Never returned. */
  hidden?: Set<string>;
  /** Below this cosine, a semantic hit is noise and is dropped. */
  minSemantic?: number;
  /** RRF constant. 60 is the usual value and is kept. */
  k?: number;
}

export interface RankedId {
  id: string;
  score: number;
  /** True when the title or an alias matched the query exactly. */
  exact: boolean;
  /** The cosine, when the title came from the semantic list. */
  semantic?: number;
}

export const DEFAULT_MIN_SEMANTIC = 0.34;

/**
 * Reciprocal rank fusion. A title that is high in both lists beats a title that
 * is high in one, which is the whole point of asking two engines.
 */
export const reciprocalRankFusion = (
  lists: ScoredId[][],
  k = 60,
): Map<string, number> => {
  const fused = new Map<string, number>();
  for (const list of lists) {
    list.forEach((entry, index) => {
      fused.set(entry.id, (fused.get(entry.id) ?? 0) + 1 / (k + index + 1));
    });
  }
  return fused;
};

/**
 * The final order. Exact matches keep their own order at the top: a short query
 * that names a title must always find that title first, whatever the cosine
 * says. Everything else is fused, boosted, and sorted deterministically.
 */
export const fuseRanked = ({
  exact,
  keyword,
  semantic,
  boosts,
  hidden,
  minSemantic = DEFAULT_MIN_SEMANTIC,
  k = 60,
}: FuseInput): RankedId[] => {
  const hiddenIds = hidden ?? new Set<string>();
  const usableSemantic = semantic.filter(
    (entry) => entry.score >= minSemantic && !hiddenIds.has(entry.id),
  );
  const usableKeyword = keyword.filter((entry) => !hiddenIds.has(entry.id));

  const fused = reciprocalRankFusion([usableKeyword, usableSemantic], k);
  const semanticById = new Map(
    usableSemantic.map((entry) => [entry.id, entry.score]),
  );

  const rows: RankedId[] = [];
  for (const [id, score] of fused) {
    rows.push({
      id,
      score: score + (boosts?.get(id) ?? 0),
      exact: false,
      semantic: semanticById.get(id),
    });
  }

  const exactRows: RankedId[] = exact
    .filter((id) => !hiddenIds.has(id))
    .map((id, index) => ({
      id,
      // Above every fused row, and in the order the exact matcher gave.
      score: 1000 - index,
      exact: true,
      semantic: semanticById.get(id),
    }));

  const exactIds = new Set(exactRows.map((row) => row.id));
  const rest = rows.filter((row) => !exactIds.has(row.id));

  return [...exactRows, ...rest].sort((a, b) => {
    if (a.exact !== b.exact) return a.exact ? -1 : 1;
    if (b.score !== a.score) return b.score - a.score;
    // Deterministic: the same query always gives the same order.
    return a.id.localeCompare(b.id);
  });
};

/** Keeps the ids of a ranked list, in order. */
export const idsOf = (rows: RankedId[]): string[] => rows.map((row) => row.id);

/** The boosts a title earns from the app's own signals. */
export const boostFor = ({
  isCue,
  inLibrary,
  inHistory,
  finished,
}: {
  isCue: boolean;
  inLibrary: boolean;
  inHistory: boolean;
  finished: boolean;
}): number => {
  let boost = 0;
  if (isCue) boost += 0.004;
  if (inLibrary) boost += 0.003;
  if (inHistory) boost += 0.002;
  // A finished title is a weaker suggestion, unless the query names it, which
  // the exact list already handles.
  if (finished) boost -= 0.002;
  return boost;
};

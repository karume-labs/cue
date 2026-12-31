import {
  matchesSearchFilters,
  type SearchFilters,
} from "@/features/search/search-filters";
import {
  SEMANTIC_FALLBACK_SCORE,
  type SearchDocument,
  scoreSearchDocument,
} from "@/features/search/search-scoring";
import type { Movie } from "@/types/movie";

interface SearchRow {
  doc: SearchDocument;
  score: number;
  order: number;
}

const titleOf = (movie: Movie): string =>
  typeof movie.title === "string" ? movie.title : "";

const byRating = (a: SearchRow, b: SearchRow): number =>
  (b.doc.movie.rating ?? 0) - (a.doc.movie.rating ?? 0) ||
  (b.doc.movie.year ?? 0) - (a.doc.movie.year ?? 0) ||
  titleOf(a.doc.movie).localeCompare(titleOf(b.doc.movie));

export const rankSearchDocuments = (
  documents: SearchDocument[],
  query: string,
  filters: SearchFilters,
  semanticIds: string[] = [],
): Movie[] => {
  if (!query.trim()) return [];
  const semanticOrder = new Map(
    semanticIds.map((id, index) => [id, index] as const),
  );
  const rows: SearchRow[] = [];
  documents.forEach((doc, order) => {
    const score = scoreSearchDocument(doc, query, filters.scope);
    const semanticIndex = semanticOrder.get(doc.movie.id);
    const allowSemantic = filters.scope === "all" && semanticIndex != null;
    const finalScore =
      score > 0
        ? score
        : allowSemantic
          ? SEMANTIC_FALLBACK_SCORE - Math.min(semanticIndex ?? 0, 500)
          : 0;
    if (finalScore > 0 && matchesSearchFilters(doc.movie, filters)) {
      rows.push({ doc, score: finalScore, order });
    }
  });

  rows.sort((a, b) => {
    const movieA = a.doc.movie;
    const movieB = b.doc.movie;
    switch (filters.sort) {
      case "rating":
        return byRating(a, b);
      case "newest":
        return (movieB.year ?? 0) - (movieA.year ?? 0) || byRating(a, b);
      case "oldest":
        return (
          (movieA.year || 9999) - (movieB.year || 9999) ||
          titleOf(movieA).localeCompare(titleOf(movieB))
        );
      case "title":
        return titleOf(movieA).localeCompare(titleOf(movieB));
      default:
        return (
          b.score - a.score ||
          a.order - b.order ||
          titleOf(movieA).localeCompare(titleOf(movieB))
        );
    }
  });
  return rows.map((row) => row.doc.movie);
};

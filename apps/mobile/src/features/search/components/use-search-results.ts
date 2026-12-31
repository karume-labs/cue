import { useMemo } from "react";
import {
  useAdvancedSearch,
  useCatalogDocs,
} from "@/features/advanced-search/use-advanced-search";
import { readSearchCatalog } from "@/features/search/search-catalog";
import { buildSearchDocument } from "@/features/search/search-documents";
import type { SearchFilters } from "@/features/search/search-filters";
import { rankSearchDocuments } from "@/features/search/search-results";
import type { SearchDocument } from "@/features/search/search-scoring";
import type { KeywordSearchResult } from "@/services/tmdb/keyword-search";
import type { Movie } from "@/types/movie";

export const useSearchResults = (
  query: string,
  movies: Movie[],
  keywordData: KeywordSearchResult | undefined,
  filters: SearchFilters,
) => {
  const catalog = useMemo(() => readSearchCatalog(), []);
  const catalogDocs = useCatalogDocs();
  const advanced = useAdvancedSearch({ query, docs: catalogDocs });
  const results = useMemo(() => {
    if (!query) return [];
    const catalogById = new Map(
      catalog.map((entry) => [entry.movie.id, entry.movie] as const),
    );
    const episodesById = new Map(
      catalog.map((entry) => [entry.movie.id, entry.episodes] as const),
    );
    const keywordName = keywordData?.keyword ?? "";
    const keywordMovies = keywordData?.items ?? [];
    const byId = new Map<string, SearchDocument>();
    const ordered: SearchDocument[] = [];

    const add = (movie: Movie, extraKeyword?: string) => {
      const local = catalogById.get(movie.id);
      const merged: Movie = local
        ? {
            ...local,
            ...movie,
            genres:
              (movie.genres ?? []).length > 0 ? movie.genres : local.genres,
            keywords: local.keywords ?? movie.keywords,
            summary: movie.summary || local.summary,
            description_full: movie.description_full || local.description_full,
            title_english: movie.title_english || local.title_english,
          }
        : movie;
      const existing = byId.get(movie.id);
      if (existing) {
        if (extraKeyword && !existing.keywords.includes(extraKeyword)) {
          existing.keywords = [...existing.keywords, extraKeyword];
        }
        return;
      }
      const doc = buildSearchDocument(
        merged,
        episodesById.get(movie.id) ?? [],
        extraKeyword ? [extraKeyword] : [],
      );
      byId.set(movie.id, doc);
      ordered.push(doc);
    };

    for (const movie of movies) add(movie);
    for (const movie of keywordMovies) {
      add(movie, keywordName || undefined);
    }
    for (const entry of catalog) {
      if (byId.has(entry.movie.id)) continue;
      const doc = buildSearchDocument(entry.movie, entry.episodes);
      byId.set(entry.movie.id, doc);
      ordered.push(doc);
    }
    return rankSearchDocuments(
      ordered,
      query,
      filters,
      advanced.semantic ? advanced.ids : [],
    );
  }, [
    catalog,
    query,
    movies,
    keywordData,
    filters,
    advanced.semantic,
    advanced.ids,
  ]);
  return { results };
};

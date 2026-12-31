import type { SearchScope } from "@/features/search/search-scoring";
import type { Movie } from "@/types/movie";

export type SearchMediaFilter = "all" | "movie" | "tv";
export type SearchSort = "relevance" | "rating" | "newest" | "oldest" | "title";

export interface SearchFilters {
  scope: SearchScope;
  mediaType: SearchMediaFilter;
  genres: string[];
  yearFrom: number | null;
  yearTo: number | null;
  minRating: number;
  language: string;
  sort: SearchSort;
}

export const DEFAULT_SEARCH_FILTERS: SearchFilters = {
  scope: "all",
  mediaType: "all",
  genres: [],
  yearFrom: null,
  yearTo: null,
  minRating: 0,
  language: "",
  sort: "relevance",
};

export const SEARCH_SCOPE_OPTIONS: { label: string; value: SearchScope }[] = [
  { label: "All", value: "all" },
  { label: "Title", value: "title" },
  { label: "Keywords", value: "keywords" },
  { label: "Episodes", value: "episodes" },
  { label: "Descriptions", value: "description" },
];

export const SEARCH_TYPE_OPTIONS: {
  label: string;
  value: SearchMediaFilter;
}[] = [
  { label: "All", value: "all" },
  { label: "Movies", value: "movie" },
  { label: "Shows", value: "tv" },
];

export const SEARCH_SORT_OPTIONS: { label: string; value: SearchSort }[] = [
  { label: "Relevance", value: "relevance" },
  { label: "Rating", value: "rating" },
  { label: "Newest", value: "newest" },
  { label: "Oldest", value: "oldest" },
  { label: "Title A-Z", value: "title" },
];

const RATING_OPTIONS = [0, 6, 7, 8, 9];
export const SEARCH_RATING_OPTIONS = RATING_OPTIONS.map((value) => ({
  label: value === 0 ? "Any" : `${value}+`,
  value,
}));

export const SEARCH_LANGUAGES: { label: string; value: string }[] = [
  { label: "Any", value: "" },
  { label: "English", value: "en" },
  { label: "Japanese", value: "ja" },
  { label: "Korean", value: "ko" },
  { label: "Spanish", value: "es" },
  { label: "French", value: "fr" },
  { label: "German", value: "de" },
  { label: "Hindi", value: "hi" },
  { label: "Chinese", value: "zh" },
  { label: "Italian", value: "it" },
  { label: "Portuguese", value: "pt" },
  { label: "Russian", value: "ru" },
  { label: "Arabic", value: "ar" },
];

export const SEARCH_GENRES = [
  "Action",
  "Adventure",
  "Animation",
  "Comedy",
  "Crime",
  "Documentary",
  "Drama",
  "Family",
  "Fantasy",
  "History",
  "Horror",
  "Kids",
  "Music",
  "Mystery",
  "Romance",
  "Science Fiction",
  "Thriller",
  "War",
  "Western",
];

// TV uses combined genre names for a few movie genres.
const GENRE_ALIASES: Record<string, string[]> = {
  Action: ["Action", "Action & Adventure"],
  Adventure: ["Adventure", "Action & Adventure"],
  Fantasy: ["Fantasy", "Sci-Fi & Fantasy"],
  "Science Fiction": ["Science Fiction", "Sci-Fi & Fantasy"],
  War: ["War", "War & Politics"],
};

export const activeSearchFilterCount = (filters: SearchFilters): number => {
  let count = 0;
  if (filters.scope !== "all") count += 1;
  if (filters.mediaType !== "all") count += 1;
  if (filters.yearFrom !== null || filters.yearTo !== null) count += 1;
  if (filters.minRating > 0) count += 1;
  if (filters.language) count += 1;
  if (filters.sort !== "relevance") count += 1;
  return count + filters.genres.length;
};

const matchesGenre = (movie: Movie, selected: string[]): boolean => {
  if (selected.length === 0) return true;
  const genres = movie.genres ?? [];
  return selected.some((genre) => {
    const aliases = GENRE_ALIASES[genre] ?? [genre];
    return aliases.some((alias) => genres.includes(alias));
  });
};

export const matchesSearchFilters = (
  movie: Movie,
  filters: SearchFilters,
): boolean => {
  if (filters.mediaType !== "all" && movie.mediaType !== filters.mediaType) {
    return false;
  }
  if (!matchesGenre(movie, filters.genres)) return false;
  if (filters.yearFrom !== null || filters.yearTo !== null) {
    const year = movie.year ?? 0;
    if (!year) return false;
    if (filters.yearFrom !== null && year < filters.yearFrom) return false;
    if (filters.yearTo !== null && year > filters.yearTo) return false;
  }
  if (filters.minRating > 0 && (movie.rating ?? 0) < filters.minRating) {
    return false;
  }
  if (filters.language && movie.language !== filters.language) return false;
  return true;
};

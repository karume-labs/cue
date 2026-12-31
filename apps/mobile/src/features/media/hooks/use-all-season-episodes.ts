import { useQueries } from "@tanstack/react-query";
import { useMemo } from "react";
import { discoverKeys } from "@/features/discover/services/queries-helpers";
import {
  fetchSeasonEpisodesWithFallback,
  readCachedSeasonEpisodes,
} from "@/services/tmdb/endpoints";
import type { TvEpisode } from "@/types/movie";

// Loads every season's episodes while an episode search is active. It uses
// the same cache keys as the single-season query, so a season already loaded
// for the show appears at once and does not fetch again.
export const useAllSeasonEpisodes = (
  tmdbId: number,
  seasons: number[],
  enabled: boolean,
) => {
  const results = useQueries({
    queries: (enabled ? seasons : []).map((season) => ({
      queryKey: [...discoverKeys.details(), "season", tmdbId, season] as const,
      queryFn: () => fetchSeasonEpisodesWithFallback(tmdbId, season),
      initialData: () =>
        tmdbId && season ? readCachedSeasonEpisodes(tmdbId, season) : undefined,
      initialDataUpdatedAt: 0,
      staleTime: 5 * 60_000,
    })),
  });
  const episodes = useMemo(
    () => results.flatMap((result) => result.data ?? []),
    [results],
  );
  const isLoading = enabled && results.some((result) => result.isLoading);
  return { episodes: episodes as TvEpisode[], isLoading };
};

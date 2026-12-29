import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import {
  discoverKeys,
  fetchMovieTorrents,
  findSeenMovie,
} from "@/features/discover/services/queries-helpers-part1";
import { fetchMediaDetail } from "@/services/tmdb/endpoints";
import type { MediaType, Movie } from "@/types/movie";

export const useMovieDetailsQuery = (
  mediaType: MediaType,
  id: number,
  options?: { enabled?: boolean },
) => {
  const queryClient = useQueryClient();
  const enabled = options?.enabled ?? Boolean(mediaType && id);
  const detailQuery = useQuery({
    queryKey: discoverKeys.detail(mediaType, id),
    queryFn: () => fetchMediaDetail(mediaType, id),
    // The title already on the grid draws the page at once; the full record
    // replaces it as soon as the TMDB answer (or its disk copy) arrives.
    // `initialDataUpdatedAt: 0` keeps it stale, so the real fetch still runs.
    initialData: () => findSeenMovie(queryClient, mediaType, id),
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60_000,
    enabled,
  });
  const detail = detailQuery.data;
  const torrentsQuery = useQuery({
    queryKey: [...discoverKeys.detail(mediaType, id), "torrents"] as const,
    queryFn: () => fetchMovieTorrents(detail as Movie),
    // It starts only after the detail record exists, and never holds back
    // the screen: the picker, episode screen and player reuse the result.
    staleTime: 5 * 60_000,
    enabled: enabled && Boolean(detail),
  });
  const data = useMemo(() => {
    if (!detail) return undefined;
    return { ...detail, torrents: torrentsQuery.data ?? detail.torrents ?? [] };
  }, [detail, torrentsQuery.data]);
  const refetch = useCallback(async () => {
    const [result] = await Promise.all([
      detailQuery.refetch(),
      torrentsQuery.refetch(),
    ]);
    return result;
  }, [detailQuery.refetch, torrentsQuery.refetch]);
  return {
    ...detailQuery,
    data,
    refetch,
    isTorrentsLoading: enabled && Boolean(detail) && torrentsQuery.isLoading,
  };
};

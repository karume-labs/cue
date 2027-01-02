import { useQuery } from "@tanstack/react-query";
import { discoverKeys } from "@/features/discover/services/queries";
import type { ReelEntry } from "@/features/reels/types";
import { fetchMediaDetail } from "@/services/tmdb/endpoints";

const POSTER_STALE_MS = 5 * 60_000;

// The poster of the show or film the moment came from, with the moment's own
// still as the fallback while the title has no TMDB record.
export const useShowPoster = (entry: ReelEntry): string | undefined => {
  const mediaType = entry.mediaType ?? "movie";
  const tmdbId = entry.tmdbId ?? 0;
  const { data } = useQuery({
    queryKey: discoverKeys.detail(mediaType, tmdbId),
    queryFn: () => fetchMediaDetail(mediaType, tmdbId),
    enabled: tmdbId > 0,
    staleTime: POSTER_STALE_MS,
    retry: false,
  });
  return data?.medium_cover_image || entry.poster;
};

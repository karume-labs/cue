import { useQuery } from "@tanstack/react-query";
import { fetchSeasonEpisodes } from "@/services/tmdb/endpoints";

// The episode name and its own still, read from TMDB once per season. The
// still is only a fallback: the card prefers a frame picked from the range the
// user marked.

const SEASON_STALE_MS = 6 * 60 * 60 * 1000;

export const useEpisodeInfo = (
  mediaType: "movie" | "tv" | undefined,
  tmdbId: number | undefined,
  season: number | undefined,
  episode: number | undefined,
): { name?: string; stillUrl?: string } => {
  const enabled =
    mediaType === "tv" &&
    tmdbId != null &&
    season != null &&
    episode != null &&
    season > 0;
  const { data } = useQuery({
    queryKey: ["season-episodes", tmdbId, season],
    queryFn: () => fetchSeasonEpisodes(tmdbId as number, season as number),
    enabled,
    staleTime: SEASON_STALE_MS,
    retry: false,
  });
  const found = data?.find((item) => item.episodeNumber === episode);
  if (!found) return {};
  return {
    name: found.name || undefined,
    stillUrl: found.stillUrl || undefined,
  };
};

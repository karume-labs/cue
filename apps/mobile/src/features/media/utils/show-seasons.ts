import type { Movie } from "@/types/movie";

// Seasons known from TMDB metadata or the highest season referenced by the
// show's torrents. Torrent seasons are clamped to the TMDB count so a bogus
// or unrelated torrent cannot balloon the list.
export const showSeasonNumbers = (movie: Movie | undefined): number[] => {
  if (movie?.mediaType !== "tv") return [];
  const tmdbSeasons = movie.numberOfSeasons ?? 0;
  const fromTorrents =
    tmdbSeasons > 0
      ? Math.max(
          0,
          ...(movie.torrents ?? [])
            .map((torrent) => torrent.season)
            .filter(
              (season): season is number =>
                season != null && season > 0 && season <= tmdbSeasons,
            ),
        )
      : Math.max(
          0,
          ...(movie.torrents ?? [])
            .map((torrent) => torrent.season)
            .filter((season): season is number => season != null),
        );
  const count = Math.max(tmdbSeasons, fromTorrents);
  if (count <= 0) return [];
  return Array.from({ length: count }, (_, index) => index + 1);
};

export const seasonsWith = (seasons: number[], season: number): number[] =>
  seasons.includes(season)
    ? seasons
    : [...seasons, season].sort((a, b) => a - b);

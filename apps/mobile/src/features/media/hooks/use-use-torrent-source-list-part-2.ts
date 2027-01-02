import { useMemo } from "react";
import type { TorrentListTarget } from "@/features/media/hooks/torrent-source-list-types";
import { useTorrentSourceListPart } from "@/features/media/hooks/use-use-torrent-source-list-part";
import {
  compareSourceHealth,
  evaluateSourceHealth,
  sortSourcesByHealth,
} from "@/features/media/services/pick-source/source-health";
import { torrentMatchesEpisode } from "@/features/media/utils/torrent-groups";
import type { Movie, MovieTorrent } from "@/types/movie";

export const useTorrentSourceListPart2 = (
  movie: Movie | null,
  target: TorrentListTarget,
) => {
  const useTorrentSourceListPartResult = useTorrentSourceListPart(
    movie,
    target,
  );
  const { query, setQuery, hasSeasonTarget } = useTorrentSourceListPartResult;
  const { filter, setFilter, showAllTorrents } = useTorrentSourceListPartResult;
  const { setShowAllTorrents, groups, hasTorrents } =
    useTorrentSourceListPartResult;
  const { results } = useTorrentSourceListPartResult;
  const filteredGroups = useMemo(() => {
    if (!movie) return [];
    let result = (() => {
      // With a season target the filter is hidden, so keep packs in play.
      if (hasSeasonTarget) {
        return groups.filter(
          (group) => group.seasonPacks.length > 0 || group.episodes.length > 0,
        );
      }
      if (filter === "seasons") {
        return groups
          .map((group) => ({ ...group, episodes: [] }))
          .filter((group) => group.seasonPacks.length > 0);
      }
      if (filter === "episodes") {
        return groups
          .map((group) => ({ ...group, seasonPacks: [] }))
          .filter((group) => group.episodes.length > 0);
      }
      return groups.filter(
        (group) => group.seasonPacks.length > 0 || group.episodes.length > 0,
      );
    })();

    const season = target.season;
    const targetEpisode = target.episode;
    if (season != null) {
      // Keep this season's packs and series packs alongside exact episode
      // releases. A pack can be opened to pick any episode in the season.
      result = result
        .map((group) => {
          if (group.season === season) {
            return {
              ...group,
              episodes:
                targetEpisode == null
                  ? group.episodes
                  : sortSourcesByHealth(
                      group.episodes.filter((torrent) =>
                        torrentMatchesEpisode(torrent, season, targetEpisode),
                      ),
                    ),
            };
          }
          if (group.season == null) {
            return { ...group, episodes: [] };
          }
          return { ...group, seasonPacks: [], episodes: [] };
        })
        .filter(
          (group) => group.seasonPacks.length > 0 || group.episodes.length > 0,
        );
    }

    if (!showAllTorrents) {
      if (movie.mediaType === "tv") {
        // TV: keep only the best season pack per group.
        result = result.map((group) => {
          if (group.seasonPacks.length <= 1) return group;
          const best = sortSourcesByHealth(group.seasonPacks)[0];
          return { ...group, seasonPacks: [best] };
        });
      } else {
        // Movies / anime: keep only the best torrent per quality level.
        result = result.map((group) => {
          const byQuality = new Map<string, MovieTorrent>();
          for (const torrent of group.seasonPacks) {
            const existing = byQuality.get(torrent.quality);
            if (!existing || compareSourceHealth(torrent, existing) < 0) {
              byQuality.set(torrent.quality, torrent);
            }
          }
          return {
            ...group,
            seasonPacks: sortSourcesByHealth([...byQuality.values()]),
          };
        });
      }
    }

    return result.sort((a, b) => {
      const best = (group: typeof a) =>
        Math.max(
          0,
          ...[...group.seasonPacks, ...group.episodes].map(
            (torrent) => evaluateSourceHealth(torrent).score,
          ),
        );
      return best(b) - best(a);
    });
  }, [
    groups,
    filter,
    hasSeasonTarget,
    movie,
    showAllTorrents,
    target.season,
    target.episode,
  ]);

  // True whenever duplicates exist for any media type - does NOT depend on
  // showAllTorrents so the toggle stays visible even after being switched on.
  return {
    query,
    setQuery,
    filter,
    setFilter,
    showAllTorrents,
    setShowAllTorrents,
    groups,
    hasTorrents,
    results,
    filteredGroups,
  };
};

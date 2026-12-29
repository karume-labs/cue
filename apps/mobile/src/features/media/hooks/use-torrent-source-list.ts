import { useMemo } from "react";
import type { TorrentListTarget } from "@/features/media/hooks/torrent-source-list-types";
import { useTorrentSourceListPart2 } from "@/features/media/hooks/use-use-torrent-source-list-part-2";
import type { Movie } from "@/types/movie";

export type { TorrentListTarget } from "@/features/media/hooks/torrent-source-list-types";

export const useTorrentSourceList = (
  movie: Movie | null,
  target: TorrentListTarget,
) => {
  const useTorrentSourceListPart2Result = useTorrentSourceListPart2(
    movie,
    target,
  );
  const { query, setQuery, filter } = useTorrentSourceListPart2Result;
  const { setFilter, showAllTorrents, setShowAllTorrents } =
    useTorrentSourceListPart2Result;
  const { groups, hasTorrents, results } = useTorrentSourceListPart2Result;
  const { filteredGroups } = useTorrentSourceListPart2Result;
  const hasCollapsedTorrents = useMemo(() => {
    if (!movie) return false;
    if (movie.mediaType === "tv") {
      return groups.some((group) => group.seasonPacks.length > 1);
    }
    // Movies / anime: check whether any quality bucket has more than one torrent.
    const byQuality = new Map<string, number>();
    for (const torrent of movie.torrents ?? []) {
      byQuality.set(torrent.quality, (byQuality.get(torrent.quality) ?? 0) + 1);
    }
    return [...byQuality.values()].some((count) => count > 1);
  }, [movie, groups]);

  const visibleTorrents = useMemo(() => {
    if (query.trim()) return results;
    return filteredGroups.flatMap((group) => [
      ...group.seasonPacks,
      ...group.episodes,
    ]);
  }, [filteredGroups, results, query]);

  const showFilters =
    movie?.mediaType === "tv" && !query.trim() && target.season == null;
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
    hasCollapsedTorrents,
    visibleTorrents,
    showFilters,
  };
};

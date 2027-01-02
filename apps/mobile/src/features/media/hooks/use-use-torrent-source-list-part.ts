import { useEffect, useMemo, useState } from "react";
import { matchesText } from "@/features/advanced-search/text-match";
import type { TorrentListTarget } from "@/features/media/hooks/torrent-source-list-types";
import { sortSourcesByHealth } from "@/features/media/services/pick-source/source-health";
import type { TorrentFilter } from "@/features/media/utils/torrent-groups";
import {
  buildTorrentGroups,
  torrentMatchesEpisode,
  torrentSearchText,
} from "@/features/media/utils/torrent-groups";
import type { Movie } from "@/types/movie";

export const useTorrentSourceListPart = (
  movie: Movie | null,
  target: TorrentListTarget,
) => {
  const [query, setQuery] = useState("");
  const hasSeasonTarget = target.season != null;
  const [filter, setFilter] = useState<TorrentFilter>(
    hasSeasonTarget ? "episodes" : "all",
  );
  const [showAllTorrents, setShowAllTorrents] = useState(false);

  // Clearing a season/episode target (e.g. "Show all sources") must also reset
  // the filter, otherwise the list stays stuck on exact episodes.
  useEffect(() => {
    setFilter(hasSeasonTarget ? "episodes" : "all");
  }, [hasSeasonTarget]);

  const groups = useMemo(() => buildTorrentGroups(movie), [movie]);
  const hasTorrents = useMemo(
    () => (movie?.torrents?.length ?? 0) > 0,
    [movie],
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const season = target.season;
    const base = (movie?.torrents ?? []).filter((torrent) => {
      if (season == null) return true;
      // A targeted search should still surface season/series packs, since
      // those are usually the only way to play a specific episode.
      if (torrent.kind === "season" && torrent.season === season) return true;
      if (torrent.kind === "series") return true;
      return (
        target.episode != null &&
        torrentMatchesEpisode(torrent, season, target.episode)
      );
    });
    const matches = sortSourcesByHealth(
      base.filter((torrent) => matchesText(torrentSearchText(torrent), q)),
    );
    if (hasSeasonTarget) return matches;
    if (filter === "seasons")
      return matches.filter((t) => t.kind === "season" || t.kind === "series");
    if (filter === "episodes")
      return matches.filter((t) => t.kind === "episode");
    return matches;
  }, [query, movie, filter, hasSeasonTarget, target.season, target.episode]);
  return {
    query,
    setQuery,
    hasSeasonTarget,
    filter,
    setFilter,
    showAllTorrents,
    setShowAllTorrents,
    groups,
    hasTorrents,
    results,
  };
};

import { sortSourcesByHealth } from "@/features/media/services/pick-source/source-health";
import {
  type TorrentGroup,
  torrentId,
} from "@/features/media/utils/torrent-groups";
import type { MovieTorrent } from "@/types/movie";

export interface TorrentSourceListProps {
  isLoading: boolean;
  groups: TorrentGroup[];
  filteredGroups: TorrentGroup[];
  results: MovieTorrent[];
  query: string;
  mode: "stream" | "download";
  selectionMode: boolean;
  selection: Map<string, MovieTorrent>;
  target: { season?: number; episode?: number };
  onRetry: () => void;
  onShowAll: () => void;
  onSelect: (torrent: MovieTorrent, mode: "stream" | "download") => void;
  onToggle: (torrent: MovieTorrent) => void;
  onOpenSeason?: (torrent: MovieTorrent) => void;
  onMore?: (torrent: MovieTorrent) => void;
  /** Torrent id whose download is starting. */
  busyId?: string | null;
  /** Source rows carry the chevron button on the right (TV lists). */
  hasRowAction?: boolean;
}

export const useTorrentSourceListState = ({
  isLoading,
  groups,
  filteredGroups,
  results,
  query,
  mode,
  selectionMode,
  selection,
  target,
  onRetry,
  onShowAll,
  onSelect,
  onToggle,
  onOpenSeason,
  onMore,
  busyId,
  hasRowAction = false,
}: TorrentSourceListProps) => {
  const targetLabel =
    target.episode != null
      ? `S${target.season}E${target.episode}`
      : `Season ${target.season}`;

  // A movie always gets one group, even with no torrents, so an empty group
  // must show the empty state. Otherwise the list is a blank screen with no way
  // to search again.
  const hasAnyTorrent = groups.some(
    (group) => group.seasonPacks.length > 0 || group.episodes.length > 0,
  );

  // The best source in the current list is marked once, never per group.
  const candidates = query.trim()
    ? results
    : filteredGroups.flatMap((group) => [
        ...group.seasonPacks,
        ...group.episodes,
      ]);
  const best = sortSourcesByHealth(candidates)[0];
  const recommendedId = best ? torrentId(best) : null;

  return {
    busyId,
    filteredGroups,
    hasAnyTorrent,
    hasRowAction,
    isLoading,
    mode,
    onMore,
    onOpenSeason,
    onRetry,
    onSelect,
    onShowAll,
    onToggle,
    query,
    recommendedId,
    results,
    selection,
    selectionMode,
    target,
    targetLabel,
  };
};

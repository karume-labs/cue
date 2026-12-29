import type { TorrentGroup } from "@/features/media/utils/torrent-groups";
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
  return {
    busyId,
    filteredGroups,
    hasAnyTorrent,
    hasRowAction,
    isLoading,
    mode,
    onOpenSeason,
    onRetry,
    onSelect,
    onShowAll,
    onToggle,
    query,
    results,
    selection,
    selectionMode,
    target,
    targetLabel,
  };
};

import { ScrollView, View } from "react-native";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { TorrentEmptyState } from "@/features/media/components/TorrentEmptyState";
import { TorrentRow } from "@/features/media/components/TorrentRow";
import {
  type TorrentGroup,
  torrentId,
} from "@/features/media/utils/torrentGroups";
import type { MovieTorrent } from "@/types/movie";

interface TorrentSourceListProps {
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
  /** Season-pack rows carry a chevron button on the right. */
  hasRowAction?: boolean;
}

export const TorrentSourceList = ({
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

  return (
    <View style={{ flex: 1 }}>
      {isLoading ? (
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 32 }}
        >
          <View className="px-4 pt-4">
            {/* Same group headings and row shape as the loaded list: label
                line and meta line, plus the chevron button when rows have one.
                Three groups fill the screen so no black gap shows below. */}
            {[0, 1, 2].map((group) => (
              <View key={`tskg-${group}`} className="mb-4">
                <Skeleton className="h-[18px] w-28 rounded-md mb-1" />
                {Array.from({ length: 4 }, (_, i) => i.toString()).map((id) => (
                  <View
                    key={`tsk-${group}-${id}`}
                    className="flex-row items-center justify-between py-4 border-b border-border/40"
                  >
                    <View className="flex-1 pr-3 gap-1.5">
                      <Skeleton className="h-5 w-3/4 rounded-md" />
                      <Skeleton className="h-3 w-1/2 rounded-md" />
                    </View>
                    {hasRowAction && (
                      <Skeleton className="size-11 rounded-xl" />
                    )}
                  </View>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      ) : !hasAnyTorrent ? (
        <TorrentEmptyState
          message="No sources found for this title. Try again in a moment or double-check the search filters."
          actionLabel="Try again"
          onAction={onRetry}
        />
      ) : target.season != null && filteredGroups.length === 0 ? (
        <TorrentEmptyState
          message={`No sources found for ${targetLabel}. Try a season or series pack instead.`}
          actionLabel="Show all sources"
          onAction={onShowAll}
        />
      ) : query.trim().length > 0 ? (
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          <View className="px-4 pt-4">
            <Text className="text-muted-foreground text-[13px] leading-[18px] font-semibold uppercase tracking-widest mb-1">
              Results {results.length > 0 && `(${results.length})`}
            </Text>
            {results.length === 0 ? (
              <View className="items-center justify-center py-10 px-6">
                <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
                  No sources match "{query.trim()}".
                </Text>
              </View>
            ) : (
              results.map((torrent) => (
                <TorrentRow
                  key={torrentId(torrent)}
                  torrent={torrent}
                  mode={mode}
                  onSelect={onSelect}
                  selectionMode={selectionMode}
                  selected={selection.has(torrentId(torrent))}
                  onToggle={onToggle}
                  onOpenSeason={onOpenSeason}
                  busy={busyId === torrentId(torrent)}
                />
              ))
            )}
          </View>
        </ScrollView>
      ) : (
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          <View className="px-4 pt-4 pb-8">
            {filteredGroups.map((group) => (
              <View key={group.title} className="mb-4">
                <Text className="text-muted-foreground text-[13px] leading-[18px] font-semibold uppercase tracking-widest mb-1">
                  {group.title}
                </Text>
                {group.seasonPacks.map((torrent) => (
                  <TorrentRow
                    key={torrentId(torrent)}
                    torrent={torrent}
                    mode={mode}
                    onSelect={onSelect}
                    selectionMode={selectionMode}
                    selected={selection.has(torrentId(torrent))}
                    onToggle={onToggle}
                    onOpenSeason={onOpenSeason}
                    busy={busyId === torrentId(torrent)}
                  />
                ))}
                {group.episodes.map((torrent) => (
                  <TorrentRow
                    key={torrentId(torrent)}
                    torrent={torrent}
                    mode={mode}
                    onSelect={onSelect}
                    selectionMode={selectionMode}
                    selected={selection.has(torrentId(torrent))}
                    onToggle={onToggle}
                    busy={busyId === torrentId(torrent)}
                    indent
                  />
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
};

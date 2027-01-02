import { View } from "react-native";
import { Text } from "@/components/ui/Text";
import { TorrentRow } from "@/features/media/components/TorrentRow";
import type { useTorrentSourceListState } from "@/features/media/components/use-torrent-source-list-state";
import { torrentId } from "@/features/media/utils/torrent-groups";

interface TorrentSourceListContentPart2Props {
  state: ReturnType<typeof useTorrentSourceListState>;
}

export const TorrentSourceListContentPart2 = ({
  state,
}: TorrentSourceListContentPart2Props) => {
  const {
    busyId,
    filteredGroups,
    hasRowAction,
    mode,
    onMore,
    onOpenSeason,
    onSelect,
    onToggle,
    recommendedId,
    selection,
    selectionMode,
  } = state;
  return (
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
              onMore={onMore}
              recommended={recommendedId === torrentId(torrent)}
              seasonAction={hasRowAction}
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
              onOpenSeason={onOpenSeason}
              onMore={onMore}
              recommended={recommendedId === torrentId(torrent)}
              seasonAction={hasRowAction}
              busy={busyId === torrentId(torrent)}
              indent
            />
          ))}
        </View>
      ))}
    </View>
  );
};

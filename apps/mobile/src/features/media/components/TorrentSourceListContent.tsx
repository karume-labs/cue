import { ScrollView, View } from "react-native";
import { Skeleton } from "@/components/ui/Skeleton";
import { Text } from "@/components/ui/Text";
import { TorrentEmptyState } from "@/features/media/components/TorrentEmptyState";
import { TorrentRow } from "@/features/media/components/TorrentRow";
import { TorrentSourceListContentPart2 } from "@/features/media/components/TorrentSourceListContentPart2";
import type { useTorrentSourceListState } from "@/features/media/components/use-torrent-source-list-state";
import { torrentId } from "@/features/media/utils/torrent-groups";

interface TorrentSourceListContentProps {
  state: ReturnType<typeof useTorrentSourceListState>;
}

export const TorrentSourceListContent = ({
  state,
}: TorrentSourceListContentProps) => {
  const {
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
  } = state;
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
                    <View className="flex-1 pr-3">
                      {/* TorrentRow: 15/22 label line and 13/18 meta line. */}
                      <Skeleton className="h-[22px] w-3/4 rounded-md" />
                      <Skeleton className="mt-0.5 h-[18px] w-1/2 rounded-md" />
                    </View>
                    {hasRowAction && (
                      <Skeleton className="size-11 rounded-md" />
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
                  onMore={onMore}
                  recommended={recommendedId === torrentId(torrent)}
                  seasonAction={hasRowAction}
                  busy={busyId === torrentId(torrent)}
                />
              ))
            )}
          </View>
        </ScrollView>
      ) : (
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          <TorrentSourceListContentPart2 state={state} />
        </ScrollView>
      )}
    </View>
  );
};

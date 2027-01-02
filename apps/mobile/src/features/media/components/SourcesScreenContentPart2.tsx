import { CalendarClock, ListFilterIcon, SearchIcon } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { TorrentFilterButton } from "@/features/media/components/TorrentFilterButton";
import { TorrentSourceList } from "@/features/media/components/TorrentSourceList";
import type { useSourcesScreenState } from "@/features/media/components/use-sources-screen-state";
import { isUnreleased, releaseLabel } from "@/features/media/utils/release";
import { SearchField } from "@/features/search/SearchField";

interface SourcesScreenContentPart2Props {
  state: ReturnType<typeof useSourcesScreenState>;
}

export const SourcesScreenContentPart2 = ({
  state,
}: SourcesScreenContentPart2Props) => {
  const {
    filter,
    filteredGroups,
    groups,
    handleClearTarget,
    handleOpenSeason,
    handleRetry,
    handleSourceMore,
    handleSelect,
    hasCollapsedTorrents,
    hasTorrents,
    isLoading,
    isTorrentsLoading,
    mediaType,
    mode,
    movie,
    query,
    results,
    selection,
    selectionMode,
    setFilter,
    setQuery,
    setShowAllTorrents,
    showAllTorrents,
    showFilters,
    startingId,
    target,
    toggleTorrent,
  } = state;
  return (
    <>
      {(isLoading || (movie && hasTorrents)) && (
        <View className="flex-row items-center gap-3 px-4 mt-3">
          {isLoading ? (
            <View
              pointerEvents="none"
              className="flex-1 flex-row items-center gap-3"
            >
              <View className="flex-1 flex-row gap-3 items-center bg-muted/50 border border-border/60 rounded-xs px-4 h-12">
                <Icon
                  as={SearchIcon}
                  className="text-muted-foreground/70"
                  size={16}
                />
                <Text className="flex-1 text-[15px] leading-[22px] text-muted-foreground/70">
                  Search by title, quality, size…
                </Text>
              </View>
              <View className="bg-card size-12 rounded-md border border-border items-center justify-center">
                <Icon
                  as={ListFilterIcon}
                  className="text-foreground"
                  size={18}
                />
              </View>
            </View>
          ) : (
            <>
              <SearchField
                value={query}
                onChangeText={setQuery}
                placeholder="Search by title, quality, size…"
              />
              <TorrentFilterButton
                filter={filter}
                onFilterChange={setFilter}
                showAllTorrents={showAllTorrents}
                onShowAllChange={setShowAllTorrents}
                showKindFilter={showFilters}
                hasCollapsedTorrents={hasCollapsedTorrents}
              />
            </>
          )}
        </View>
      )}

      {/* List: a title that is not out yet has nothing to pick. */}
      {movie && isUnreleased(movie) ? (
        <View className="flex-1 items-center justify-center gap-2 px-8">
          <Icon
            as={CalendarClock}
            size={28}
            className="text-muted-foreground"
          />
          <Text className="text-foreground text-[17px] leading-[24px] font-bold text-center">
            {releaseLabel(movie)}
          </Text>
          <Text className="text-muted-foreground text-[13px] leading-[18px] text-center">
            This title is not out yet, so there is no source to play or
            download.
          </Text>
        </View>
      ) : (
        <TorrentSourceList
          isLoading={isLoading || (isTorrentsLoading && !hasTorrents)}
          groups={groups}
          filteredGroups={filteredGroups}
          results={results}
          query={query}
          mode={mode}
          selectionMode={selectionMode}
          selection={selection}
          target={target}
          onRetry={handleRetry}
          onShowAll={handleClearTarget}
          onSelect={handleSelect}
          onToggle={toggleTorrent}
          onOpenSeason={handleOpenSeason}
          onMore={handleSourceMore}
          busyId={startingId}
          hasRowAction={mediaType === "tv"}
        />
      )}
    </>
  );
};

import {
  CheckCircle,
  ChevronLeft,
  Film,
  History as HistoryIcon,
  Play,
  Trash2,
} from "lucide-react-native";
import { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import HistoryFilterButton from "@/features/history/components/HistoryFilterButton";
import {
  activeHistoryFilterCount,
  buildHistoryDisplayRows,
  buildHistoryGroups,
  buildHistoryItems,
  DEFAULT_HISTORY_FILTERS,
  defaultHistoryView,
  filterAndSortHistoryGroups,
  type HistoryDisplayRow,
  type HistoryFilters,
  type HistoryGroup,
  type HistoryItem,
  type HistoryViewMode,
  type HistoryViewOption,
  historyDayLabel,
  historyTimeLabel,
} from "@/features/history/history";
import {
  playEpisode,
  playMovie,
} from "@/features/media/services/pickSource/playActions";
import SearchField from "@/features/search/SearchField";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";
import { selectDownloadStatesSignature } from "@/features/shared/store/selectors";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { PRIMARY } from "@/lib/colors";
import { formatTime } from "@/lib/format";
import { router } from "@/lib/navigation";
import type { Movie } from "@/types/movie";

type ConfirmState =
  | { kind: "clear" }
  | { kind: "delete"; title: string; keys: string[]; note?: string }
  | null;

const GLOBAL_VIEW_OPTIONS: { value: HistoryViewMode; label: string }[] = [
  { value: "show", label: "Shows" },
  { value: "franchise", label: "Franchises" },
  { value: "season", label: "Seasons" },
  { value: "episode", label: "Episodes" },
];

const WatchHistoryScreen = () => {
  const insets = useSafeAreaInsets();
  const watchHistory = useAppStore((state) => state.watchHistory);
  const bookmarks = useAppStore((state) => state.bookmarks);
  const downloadsSignature = useAppStore(selectDownloadStatesSignature);
  const settings = useAppStore((state) => state.settings);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const setWatched = useAppStore((state) => state.setWatched);
  const removeWatchHistoryEntry = useAppStore(
    (state) => state.removeWatchHistoryEntry,
  );
  const clearWatchHistory = useAppStore((state) => state.clearWatchHistory);

  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<HistoryFilters>(
    DEFAULT_HISTORY_FILTERS,
  );
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [resumingKey, setResumingKey] = useState<string | null>(null);
  const resumingRef = useRef<string | null>(null);

  const enabled = settings.watchHistoryEnabled !== false;
  const preferredQuality = settings.preferredQuality ?? "720p";
  const globalMode: HistoryViewMode = settings.historyViewMode ?? "show";
  const overrides = settings.historyViewOverrides ?? {};

  // Old entries may have no stored Movie. Bookmarks and downloads still carry
  // the full record, so those fill the gap.
  const fallbackMovies = useMemo(() => {
    void downloadsSignature;
    const byId: Record<string, HistoryItem["movie"]> = {};
    for (const movie of bookmarks) byId[movie.id] = movie;
    for (const download of Object.values(useAppStore.getState().downloads)) {
      byId[download.movie.id] = download.movie;
    }
    return byId;
    // downloadsSignature changes only when a download's state or file changes.
  }, [bookmarks, downloadsSignature]);

  const allItems = useMemo(
    () => buildHistoryItems(watchHistory, fallbackMovies),
    [watchHistory, fallbackMovies],
  );
  const allGroups = useMemo(
    () =>
      buildHistoryGroups(
        allItems,
        globalMode === "franchise" ? "franchise" : "show",
      ),
    [allItems, globalMode],
  );
  const groups = useMemo(
    () => filterAndSortHistoryGroups(allGroups, filters, query),
    [allGroups, filters, query],
  );
  const rows = useMemo(
    () => buildHistoryDisplayRows(groups, globalMode, overrides),
    [groups, globalMode, overrides],
  );
  const genres = useMemo(
    () =>
      Array.from(new Set(allItems.flatMap((item) => item.movie.genres))).sort(
        (a, b) => a.localeCompare(b),
      ),
    [allItems],
  );
  const activeFilterCount = activeHistoryFilterCount(filters);
  const isFiltered = activeFilterCount > 0 || query.trim().length > 0;

  const openDetail = (item: HistoryItem) => {
    router.push(`/media/${item.movie.mediaType}/${item.movie.tmdbId}` as never);
  };

  const resumeItem = async (item: HistoryItem) => {
    if (item.movie.mediaType === "tv") {
      if (item.episode) {
        if (resumingRef.current) return;
        resumingRef.current = item.key;
        setResumingKey(item.key);
        try {
          await playEpisode(
            item.movie,
            item.episode.season,
            item.episode.episode,
            { preferredQuality, resume: true },
          );
        } finally {
          resumingRef.current = null;
          setResumingKey(null);
        }
      } else {
        openDetail(item);
      }
      return;
    }
    playMovie(item.movie, preferredQuality, true);
  };

  const markWatched = (item: HistoryItem) => {
    setWatched(item.key, true, item.movie, item.durationSeconds);
  };

  const markItemsWatched = (items: HistoryItem[]) => {
    for (const item of items) {
      if (!item.watched) {
        setWatched(item.key, true, item.movie, item.durationSeconds);
      }
    }
  };

  const changeGlobalView = (mode: HistoryViewMode) => {
    // A new global view applies to every title again.
    updateSettings({ historyViewMode: mode, historyViewOverrides: {} });
  };

  const changeGroupView = (group: HistoryGroup, mode: HistoryViewMode) => {
    const next = { ...overrides };
    if (mode === defaultHistoryView(group, globalMode)) {
      delete next[group.key];
    } else {
      next[group.key] = mode;
    }
    // Saved with the rest of the settings so the choice survives a new visit.
    updateSettings({ historyViewOverrides: next });
  };

  const confirmDeleteGroup = (
    title: string,
    items: HistoryItem[],
    note?: string,
  ) => {
    setConfirm({
      kind: "delete",
      title,
      keys: items.map((item) => item.key),
      note,
    });
  };

  const resetFilters = () => {
    setFilters(DEFAULT_HISTORY_FILTERS);
    setQuery("");
  };

  const confirmTitle =
    confirm?.kind === "clear" ? "Clear watch history" : "Delete from history";
  const confirmMessage =
    confirm?.kind === "clear"
      ? `Remove all ${allItems.length} watch history ${
          allItems.length === 1 ? "entry" : "entries"
        }? This cannot be undone.`
      : confirm?.kind === "delete"
        ? confirm.keys.length > 1
          ? `Remove ${confirm.keys.length} saved entries for "${confirm.title}"${
              confirm.note ? ` (${confirm.note})` : ""
            } from your watch history? This cannot be undone.`
          : `Remove "${confirm.title}"${
              confirm.note ? ` ${confirm.note}` : ""
            } from your watch history?`
        : "";

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={["top"]}>
        <View className="flex-row items-center gap-3 px-4 py-3">
          <HelpTouchable
            help={HELP.back}
            onPress={() => router.back()}
            accessibilityLabel="Back"
            className="size-10 bg-muted/60 items-center justify-center rounded-md border border-border/10"
          >
            <Icon as={ChevronLeft} size={20} className="text-foreground" />
          </HelpTouchable>
          <Text variant="title" className="flex-1 text-foreground">
            Watch History
          </Text>
          {allItems.length > 0 && (
            <TouchableOpacity
              onPress={() => setConfirm({ kind: "clear" })}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear all watch history"
              className="min-h-9 justify-center px-2"
            >
              <Text className="text-primary/70 text-[13px] leading-[18px] font-semibold">
                Clear all
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>

      {!enabled && (
        <View className="mx-5 mt-2 rounded-md border border-primary/30 bg-primary/10 p-4">
          <View className="flex-row gap-3">
            <View className="size-9 rounded-md bg-primary/15 items-center justify-center">
              <Icon as={HistoryIcon} size={18} className="text-primary" />
            </View>
            <View className="flex-1">
              <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
                History tracking is off
              </Text>
              <Text className="text-[13px] leading-[18px] text-muted-foreground mt-0.5">
                New watches and progress are not saved. Existing items stay here
                until you clear them.
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => updateSettings({ watchHistoryEnabled: true })}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Turn on history tracking"
            className="mt-3 h-10 rounded-md border border-primary/30 bg-primary/15 items-center justify-center"
          >
            <Text className="text-[13px] leading-[18px] font-semibold text-primary">
              Turn on tracking
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View className="flex-row items-center gap-3 px-5 mt-4">
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder="Search by title, genre, year..."
        />
        <HistoryFilterButton
          filters={filters}
          genres={genres}
          onChange={setFilters}
        />
      </View>

      <View className="flex-row items-center gap-2 px-5 mt-3">
        <Text className="text-[12px] leading-[16px] font-semibold text-muted-foreground">
          View
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flex: 1 }}
          contentContainerStyle={{ gap: 6, paddingRight: 20 }}
        >
          {GLOBAL_VIEW_OPTIONS.map((option) => {
            const selected = globalMode === option.value;
            return (
              <TouchableOpacity
                key={option.value}
                onPress={() => changeGlobalView(option.value)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`Show history by ${option.label}`}
                accessibilityState={{ selected }}
                className={`h-8 justify-center px-3 rounded-md border ${
                  selected
                    ? "bg-primary/15 border-primary/40"
                    : "bg-muted/40 border-border/50"
                }`}
              >
                <Text
                  className={`text-[13px] leading-[18px] font-semibold ${
                    selected ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 14,
          paddingBottom: insets.bottom + 32,
          flexGrow: 1,
        }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          allGroups.length > 0 ? (
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                {isFiltered
                  ? `${groups.length} of ${allGroups.length} titles`
                  : `${allGroups.length} title${allGroups.length === 1 ? "" : "s"}`}
              </Text>
              {isFiltered && (
                <TouchableOpacity
                  onPress={resetFilters}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Reset history filters"
                >
                  <Text className="text-[13px] leading-[18px] font-semibold text-primary">
                    Reset filters
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : null
        }
        ListEmptyComponent={
          <View className="items-center pt-16 px-6 gap-3">
            <View className="size-14 rounded-md bg-card border border-border/60 items-center justify-center">
              <Icon as={HistoryIcon} size={22} className="text-primary" />
            </View>
            <Text className="text-foreground font-bold text-[17px] leading-[24px] text-center">
              {allGroups.length === 0
                ? "No watch history yet"
                : "No history items match"}
            </Text>
            <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
              {allGroups.length === 0
                ? enabled
                  ? "Start a movie or an episode and it will appear here with its progress."
                  : "Turn on tracking to save the movies and episodes you watch."
                : "Try a different search or filter."}
            </Text>
            {allGroups.length === 0 && !enabled && (
              <TouchableOpacity
                onPress={() => updateSettings({ watchHistoryEnabled: true })}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Turn on history tracking"
                className="mt-2 min-h-10 px-4 justify-center rounded-md bg-primary"
              >
                <Text className="text-[13px] leading-[18px] font-bold text-primary-foreground">
                  Turn on tracking
                </Text>
              </TouchableOpacity>
            )}
            {allGroups.length > 0 && isFiltered && (
              <TouchableOpacity
                onPress={resetFilters}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Reset history filters"
                className="mt-2 min-h-10 px-4 justify-center rounded-md border border-border/60 bg-muted/50"
              >
                <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
                  Reset filters
                </Text>
              </TouchableOpacity>
            )}
          </View>
        }
        renderItem={({ item: row }) => (
          <HistoryDisplayItem
            row={row}
            onChangeGroupView={changeGroupView}
            onOpen={(item) => openDetail(item)}
            onResume={(item) => resumeItem(item)}
            onMarkWatched={markWatched}
            onMarkItemsWatched={markItemsWatched}
            onDeleteItem={(item) =>
              setConfirm({
                kind: "delete",
                title: item.movie.title,
                keys: [item.key],
                note: item.episode?.label,
              })
            }
            onDeleteGroup={confirmDeleteGroup}
            resumingKey={resumingKey}
          />
        )}
      />

      <ConfirmSheet
        open={confirm != null}
        title={confirmTitle}
        message={confirmMessage}
        actions={[
          { label: "Cancel", variant: "outline", onPress: () => {} },
          {
            label: confirm?.kind === "clear" ? "Clear all" : "Delete",
            variant: "destructive",
            onPress: () => {
              if (confirm?.kind === "clear") clearWatchHistory();
              else if (confirm?.kind === "delete") {
                for (const key of confirm.keys) {
                  removeWatchHistoryEntry(key);
                }
              }
              setConfirm(null);
            },
          },
        ]}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
      />
    </View>
  );
};

const HistoryDisplayItem: React.FC<{
  row: HistoryDisplayRow;
  onChangeGroupView: (group: HistoryGroup, mode: HistoryViewMode) => void;
  onOpen: (item: HistoryItem) => void;
  onResume: (item: HistoryItem) => void;
  onMarkWatched: (item: HistoryItem) => void;
  onMarkItemsWatched: (items: HistoryItem[]) => void;
  onDeleteItem: (item: HistoryItem) => void;
  onDeleteGroup: (title: string, items: HistoryItem[], note?: string) => void;
  resumingKey: string | null;
}> = ({
  row,
  onChangeGroupView,
  onOpen,
  onResume,
  onMarkWatched,
  onMarkItemsWatched,
  onDeleteItem,
  onDeleteGroup,
  resumingKey,
}) => {
  if (row.type === "item") {
    const item = row.item;
    return (
      <HistoryRow
        item={item}
        resuming={resumingKey === item.key}
        onOpen={() => onOpen(item)}
        onResume={() => onResume(item)}
        onMarkWatched={() => onMarkWatched(item)}
        onDelete={() => onDeleteItem(item)}
      />
    );
  }

  if (row.type === "header") {
    const group = row.group;
    return (
      <View className="mb-1 px-1">
        <Text
          numberOfLines={1}
          className="text-[16px] leading-[22px] font-bold text-foreground"
        >
          {group.kind === "franchise"
            ? `${group.title} franchise`
            : group.title}
        </Text>
        <Text
          numberOfLines={1}
          className="text-[12px] leading-[16px] text-muted-foreground"
        >
          {group.kind === "franchise" && group.memberTitles.length > 1
            ? `Franchise · ${group.memberTitles.join(" · ")}`
            : `${group.watchedCount} of ${group.items.length} watched`}
        </Text>
        <HistoryViewChips
          options={row.options}
          value={row.view}
          onChange={(mode) => onChangeGroupView(group, mode)}
        />
      </View>
    );
  }

  if (row.type === "season") {
    const { group, season } = row;
    const latestItem = season.items[0];
    return (
      <AggregateCard
        movie={season.movie}
        title={season.title}
        badge={season.season != null ? `Season ${season.season}` : "Show"}
        watchedCount={season.watchedCount}
        totalCount={season.items.length}
        progress={season.progress}
        watched={season.watched}
        updatedAt={season.updatedAt}
        latestEpisodeLabel={latestItem?.episode?.label}
        resumeItem={season.resumeItem}
        resuming={
          season.resumeItem != null && resumingKey === season.resumeItem.key
        }
        onOpen={() => latestItem && onOpen(latestItem)}
        onResume={() => season.resumeItem && onResume(season.resumeItem)}
        onMarkWatched={() => onMarkItemsWatched(season.items)}
        onDelete={() =>
          onDeleteGroup(
            group.title,
            season.items,
            season.season != null ? `Season ${season.season}` : undefined,
          )
        }
      />
    );
  }

  const group = row.group;
  const latestItem = group.items[0];
  return (
    <AggregateCard
      movie={group.movie}
      title={group.title}
      badge={
        group.kind === "franchise"
          ? group.memberTitles.length > 1
            ? `Franchise · ${group.memberTitles.length} titles`
            : "Franchise"
          : undefined
      }
      subtitle={
        group.kind === "franchise" && group.memberTitles.length > 1
          ? group.memberTitles.join(" · ")
          : undefined
      }
      watchedCount={group.watchedCount}
      totalCount={group.items.length}
      progress={group.progress}
      watched={group.watched}
      updatedAt={group.updatedAt}
      latestEpisodeLabel={latestItem?.episode?.label}
      resumeItem={group.resumeItem}
      resuming={
        group.resumeItem != null && resumingKey === group.resumeItem.key
      }
      view={row.view}
      viewOptions={row.options}
      onChangeView={(mode) => onChangeGroupView(group, mode)}
      onOpen={() => latestItem && onOpen(latestItem)}
      onResume={() => group.resumeItem && onResume(group.resumeItem)}
      onMarkWatched={() => onMarkItemsWatched(group.items)}
      onDelete={() => onDeleteGroup(group.title, group.items)}
    />
  );
};

const HistoryViewChips: React.FC<{
  options: HistoryViewOption[];
  value: HistoryViewMode;
  onChange: (value: HistoryViewMode) => void;
}> = ({ options, value, onChange }) => (
  <View className="flex-row flex-wrap items-center gap-1.5 mt-2">
    {options.map((option) => {
      const selected = option.value === value;
      return (
        <TouchableOpacity
          key={option.value}
          onPress={() => onChange(option.value)}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={`Show this title as ${option.label}`}
          accessibilityState={{ selected }}
          className={`px-2 py-1 rounded-md border ${
            selected
              ? "bg-primary/15 border-primary/40"
              : "bg-muted/50 border-border/50"
          }`}
        >
          <Text
            className={`text-[11px] leading-[15px] font-semibold ${
              selected ? "text-primary" : "text-muted-foreground"
            }`}
          >
            {option.label}
          </Text>
        </TouchableOpacity>
      );
    })}
  </View>
);

const AggregateCard: React.FC<{
  movie: Movie;
  title: string;
  badge?: string;
  subtitle?: string;
  watchedCount: number;
  totalCount: number;
  progress: number;
  watched: boolean;
  updatedAt: number;
  latestEpisodeLabel?: string;
  resumeItem?: HistoryItem;
  resuming?: boolean;
  view?: HistoryViewMode;
  viewOptions?: HistoryViewOption[];
  onChangeView?: (value: HistoryViewMode) => void;
  onOpen: () => void;
  onResume: () => void;
  onMarkWatched: () => void;
  onDelete: () => void;
}> = ({
  movie,
  title,
  badge,
  subtitle,
  watchedCount,
  totalCount,
  progress,
  watched,
  updatedAt,
  latestEpisodeLabel,
  resumeItem,
  resuming,
  view,
  viewOptions,
  onChangeView,
  onOpen,
  onResume,
  onMarkWatched,
  onDelete,
}) => {
  const cover = movie.medium_cover_image;
  const day = historyDayLabel(updatedAt);
  const time = historyTimeLabel(updatedAt);
  const accessibilityTitle = badge ? `${title} ${badge}` : title;

  return (
    <View className="bg-card border border-border/50 rounded-md p-3 mb-3">
      <View className="flex-row gap-3">
        <TouchableOpacity
          onPress={onOpen}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={`Open ${title}`}
        >
          <View className="w-[72px] h-[108px] rounded-md overflow-hidden bg-muted items-center justify-center">
            {cover ? (
              <Image
                source={{ uri: cover }}
                className="w-full h-full"
                resizeMode="cover"
              />
            ) : (
              <Icon as={Film} size={20} className="text-muted-foreground" />
            )}
          </View>
        </TouchableOpacity>

        <View className="flex-1">
          <TouchableOpacity
            onPress={onOpen}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`Open ${title}`}
          >
            <Text
              numberOfLines={2}
              className="text-[15px] leading-[22px] font-semibold text-foreground"
            >
              {title}
            </Text>
            <View className="flex-row items-center flex-wrap gap-1.5 mt-1">
              {badge && (
                <View className="rounded-xs bg-primary/15 px-1.5 py-0.5">
                  <Text className="text-[11px] leading-[15px] font-bold text-primary">
                    {badge}
                  </Text>
                </View>
              )}
              {movie.year ? (
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  {movie.year}
                </Text>
              ) : null}
              {movie.genres.length > 0 && (
                <>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground/50">
                    •
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="flex-1 text-[13px] leading-[18px] text-muted-foreground"
                  >
                    {movie.genres.slice(0, 2).join(", ")}
                  </Text>
                </>
              )}
            </View>
            {subtitle && (
              <Text
                numberOfLines={2}
                className="mt-1 text-[12px] leading-[16px] text-muted-foreground"
              >
                {subtitle}
              </Text>
            )}
          </TouchableOpacity>

          <View className="mt-2">
            {watched ? (
              <View className="flex-row items-center gap-1.5">
                <Icon as={CheckCircle} size={13} className="text-primary" />
                <Text className="text-[13px] leading-[18px] font-semibold text-primary">
                  Watched
                  {totalCount > 1 ? ` · ${watchedCount} of ${totalCount}` : ""}
                </Text>
              </View>
            ) : (
              <>
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    {Math.round(progress)}% watched
                  </Text>
                  {totalCount > 1 && (
                    <Text className="text-[13px] leading-[18px] text-muted-foreground">
                      {watchedCount} of {totalCount} watched
                    </Text>
                  )}
                </View>
                <View className="h-1.5 bg-primary/20 rounded-md">
                  <View
                    className="h-full bg-primary rounded-md"
                    style={{
                      width: `${progress > 0 ? Math.max(2, progress) : 0}%`,
                    }}
                  />
                </View>
              </>
            )}
          </View>

          <Text className="mt-1.5 text-[13px] leading-[18px] text-muted-foreground/80">
            {day}
            {time ? ` · ${time}` : ""}
            {latestEpisodeLabel ? ` · Last ${latestEpisodeLabel}` : ""}
          </Text>

          {viewOptions && view && onChangeView && (
            <HistoryViewChips
              options={viewOptions}
              value={view}
              onChange={onChangeView}
            />
          )}
        </View>

        <View className="items-center justify-center gap-2">
          {resumeItem && !watched && (
            <HelpTouchable
              help={HELP.historyResume}
              onPress={onResume}
              disabled={resuming}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`Resume ${accessibilityTitle}`}
              accessibilityState={{ busy: resuming, disabled: resuming }}
              className="size-11 rounded-md bg-primary/15 items-center justify-center"
            >
              {resuming ? (
                <ActivityIndicator size="small" color={PRIMARY} />
              ) : (
                <Icon
                  as={Play}
                  size={15}
                  className="text-primary fill-primary"
                />
              )}
            </HelpTouchable>
          )}
          {!watched && (
            <HelpTouchable
              help={HELP.historyWatched}
              onPress={onMarkWatched}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`Mark ${accessibilityTitle} as watched`}
              className="size-9 rounded-md bg-muted/70 items-center justify-center"
            >
              <Icon
                as={CheckCircle}
                size={16}
                className="text-muted-foreground"
              />
            </HelpTouchable>
          )}
          <HelpTouchable
            help={HELP.historyDelete}
            onPress={onDelete}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${accessibilityTitle} from watch history`}
            className="size-9 rounded-md border border-primary/20 bg-primary/10 items-center justify-center"
          >
            <Icon as={Trash2} size={15} className="text-primary/70" />
          </HelpTouchable>
        </View>
      </View>
    </View>
  );
};

const HistoryRow: React.FC<{
  item: HistoryItem;
  resuming?: boolean;
  onOpen: () => void;
  onResume: () => void;
  onMarkWatched: () => void;
  onDelete: () => void;
}> = ({ item, resuming, onOpen, onResume, onMarkWatched, onDelete }) => {
  const cover = item.movie.medium_cover_image;
  const remaining = Math.max(0, item.durationSeconds - item.currentTime);
  const day = historyDayLabel(item.updatedAt);
  const time = historyTimeLabel(item.updatedAt);

  return (
    <View className="bg-card border border-border/50 rounded-md p-3 mb-3">
      <View className="flex-row gap-3">
        <TouchableOpacity
          onPress={onOpen}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={`Open ${item.movie.title}`}
        >
          <View className="w-[72px] h-[108px] rounded-md overflow-hidden bg-muted items-center justify-center">
            {cover ? (
              <Image
                source={{ uri: cover }}
                className="w-full h-full"
                resizeMode="cover"
              />
            ) : (
              <Icon as={Film} size={20} className="text-muted-foreground" />
            )}
          </View>
        </TouchableOpacity>

        <View className="flex-1">
          <TouchableOpacity
            onPress={onOpen}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`Open ${item.movie.title}`}
          >
            <Text
              numberOfLines={2}
              className="text-[15px] leading-[22px] font-semibold text-foreground"
            >
              {item.movie.title}
            </Text>
            <View className="flex-row items-center flex-wrap gap-1.5 mt-1">
              {item.episode && (
                <View className="rounded-xs bg-primary/15 px-1.5 py-0.5">
                  <Text className="text-[11px] leading-[15px] font-bold text-primary">
                    {item.episode.label}
                  </Text>
                </View>
              )}
              {item.movie.year ? (
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  {item.movie.year}
                </Text>
              ) : null}
              {item.movie.genres.length > 0 && (
                <>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground/50">
                    •
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="flex-1 text-[13px] leading-[18px] text-muted-foreground"
                  >
                    {item.movie.genres.slice(0, 2).join(", ")}
                  </Text>
                </>
              )}
            </View>
          </TouchableOpacity>

          <View className="mt-2">
            {item.watched ? (
              <View className="flex-row items-center gap-1.5">
                <Icon as={CheckCircle} size={13} className="text-primary" />
                <Text className="text-[13px] leading-[18px] font-semibold text-primary">
                  Watched
                </Text>
              </View>
            ) : (
              <>
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    {Math.round(item.progress)}% watched
                  </Text>
                  {item.durationSeconds > 0 && (
                    <Text className="text-[13px] leading-[18px] text-muted-foreground">
                      {formatTime(remaining)} left
                    </Text>
                  )}
                </View>
                <View className="h-1.5 bg-primary/20 rounded-md">
                  <View
                    className="h-full bg-primary rounded-md"
                    style={{ width: `${Math.max(2, item.progress)}%` }}
                  />
                </View>
              </>
            )}
          </View>

          <Text className="mt-1.5 text-[13px] leading-[18px] text-muted-foreground/80">
            {day}
            {time ? ` · ${time}` : ""}
          </Text>
        </View>

        <View className="items-center justify-center gap-2">
          {!item.watched && (
            <HelpTouchable
              help={HELP.historyResume}
              onPress={onResume}
              disabled={resuming}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={
                item.episode
                  ? `Resume ${item.movie.title} ${item.episode.label}`
                  : `Resume ${item.movie.title}`
              }
              accessibilityState={{ busy: resuming, disabled: resuming }}
              className="size-11 rounded-md bg-primary/15 items-center justify-center"
            >
              {resuming ? (
                <ActivityIndicator size="small" color={PRIMARY} />
              ) : (
                <Icon
                  as={Play}
                  size={15}
                  className="text-primary fill-primary"
                />
              )}
            </HelpTouchable>
          )}
          {!item.watched && (
            <HelpTouchable
              help={HELP.historyWatched}
              onPress={onMarkWatched}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`Mark ${item.movie.title} as watched`}
              className="size-9 rounded-md bg-muted/70 items-center justify-center"
            >
              <Icon
                as={CheckCircle}
                size={16}
                className="text-muted-foreground"
              />
            </HelpTouchable>
          )}
          <HelpTouchable
            help={HELP.historyDelete}
            onPress={onDelete}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${item.movie.title} from watch history`}
            className="size-9 rounded-md border border-primary/20 bg-primary/10 items-center justify-center"
          >
            <Icon as={Trash2} size={15} className="text-primary/70" />
          </HelpTouchable>
        </View>
      </View>
    </View>
  );
};

export default WatchHistoryScreen;

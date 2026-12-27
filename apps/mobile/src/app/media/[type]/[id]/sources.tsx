import { useLocalSearchParams } from "expo-router";
import {
  CalendarClock,
  ChevronLeft,
  ListFilterIcon,
  SearchIcon,
  X,
} from "lucide-react-native";
import { useCallback, useRef, useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { useMovieDetailsQuery } from "@/features/discover/services/queries";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { BulkDownloadBar } from "@/features/media/components/BulkDownloadBar";
import TorrentFilterButton from "@/features/media/components/TorrentFilterButton";
import { TorrentSourceList } from "@/features/media/components/TorrentSourceList";
import { useTorrentSelection } from "@/features/media/hooks/useTorrentSelection";
import { useTorrentSourceList } from "@/features/media/hooks/useTorrentSourceList";
import { pushToPlayer } from "@/features/media/services/pickSource/routeBuilder";
import { isUnreleased, releaseLabel } from "@/features/media/utils/release";
import { torrentId } from "@/features/media/utils/torrentGroups";
import SearchField from "@/features/search/SearchField";
import { toast } from "@/features/shared/store/toastStore";
import { router } from "@/lib/navigation";
import { DownloadService } from "@/services/downloads/DownloadManager";
import { magnetFromHash } from "@/services/torrents/magnet";
import type { Movie, MovieTorrent } from "@/types/movie";

// Full-screen source picker (replaces the old torrent-picker bottom sheet).
// Explicitly lists every torrent for a title - search, filter, whole-pack
// download, and multi-select bulk download. One-tap play uses auto source
// selection instead; this screen is for when the user wants to choose.

const parseTargetNumber = (value?: string | string[]): number | undefined => {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw == null || raw.trim() === "") return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
};

const SourcesScreen = () => {
  const params = useLocalSearchParams<{
    type: string;
    id: string;
    mode?: string;
    season?: string;
    episode?: string;
  }>();
  const mediaType =
    (Array.isArray(params.type) ? params.type[0] : params.type) === "tv"
      ? "tv"
      : "movie";
  const tmdbId = Number(Array.isArray(params.id) ? params.id[0] : params.id);
  const mode =
    (Array.isArray(params.mode) ? params.mode[0] : params.mode) === "download"
      ? "download"
      : "stream";
  const target = {
    season: parseTargetNumber(params.season),
    episode: parseTargetNumber(params.episode),
  };

  const {
    data: movie,
    isLoading,
    isTorrentsLoading,
    refetch,
  } = useMovieDetailsQuery(mediaType, tmdbId);

  const [startingId, setStartingId] = useState<string | null>(null);
  const startingRef = useRef<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const bulkBusyRef = useRef(false);
  const {
    selectionMode,
    selection,
    selectedTorrents,
    toggle: toggleTorrent,
    selectAll: selectAllVisible,
    clear: clearSelection,
    toggleMode: handleToggleSelectionMode,
  } = useTorrentSelection();
  const {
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
  } = useTorrentSourceList(movie ?? null, target);

  const handleRetry = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const handleClearTarget = useCallback(() => {
    router.setParams({ season: undefined, episode: undefined });
  }, []);

  const handleOpenSeason = useCallback(
    (torrent: MovieTorrent) => {
      if (movie?.mediaType !== "tv") return;
      const season = torrent.season ?? 1;
      router.push({
        pathname: "/media/[type]/[id]/season/[season]",
        params: {
          type: movie.mediaType,
          id: movie.tmdbId,
          season: String(season),
          torrentHash: torrent.hash,
          ...(torrent.magnet
            ? { torrentMagnet: encodeURIComponent(torrent.magnet) }
            : {}),
        },
      });
    },
    [movie],
  );

  // Start one torrent download with an immediate spinner on its row. The lock
  // ignores a second tap until the daemon has accepted this one. A toast
  // confirms the start or reports why it failed.
  const startOneDownload = useCallback(
    (movie: Movie, torrent: MovieTorrent) => {
      if (startingRef.current || bulkBusyRef.current) return;
      const id = torrentId(torrent);
      startingRef.current = id;
      setStartingId(id);
      DownloadService.startTorrentDownload(movie, torrent)
        .then(() => {
          toast(`Downloading ${movie.title}`, "success");
        })
        .catch((error) => {
          toast(
            error instanceof Error && error.message
              ? error.message
              : "Could not start this download.",
            "error",
          );
        })
        .finally(() => {
          if (startingRef.current === id) {
            startingRef.current = null;
            setStartingId(null);
          }
        });
    },
    [],
  );

  const handleSelect = useCallback(
    (torrent: MovieTorrent, selectedMode: "stream" | "download") => {
      if (!movie || isUnreleased(movie)) return;

      // Season/series packs hold many episodes - stream via the season screen
      // (probes the pack), download the whole pack directly.
      if (
        movie.mediaType === "tv" &&
        (torrent.kind === "season" || torrent.kind === "series")
      ) {
        if (selectedMode === "stream") {
          handleOpenSeason(torrent);
        } else {
          startOneDownload(movie, torrent);
        }
        return;
      }

      if (selectedMode === "stream") {
        const magnet =
          torrent.magnet ?? magnetFromHash(torrent.hash, movie.title);
        // Keep the episode number on the player route so watch history and
        // the catch-up of earlier episodes know which episode is playing.
        const season =
          movie.mediaType === "tv"
            ? (torrent.season ?? target.season)
            : undefined;
        const episode =
          movie.mediaType === "tv"
            ? (torrent.episode ?? target.episode)
            : undefined;
        pushToPlayer(movie, {
          mode: "stream",
          magnet,
          hash: torrent.hash,
          season,
          episode,
        });
        return;
      }

      startOneDownload(movie, torrent);
    },
    [movie, handleOpenSeason, startOneDownload, target.season, target.episode],
  );

  const handleBulkDownload = useCallback(() => {
    if (!movie || isUnreleased(movie) || selectedTorrents.length === 0) return;
    if (bulkBusyRef.current || startingRef.current) return;
    bulkBusyRef.current = true;
    setBulkBusy(true);
    const torrents = [...selectedTorrents];
    (async () => {
      let failed = 0;
      const errors: string[] = [];
      try {
        for (const torrent of torrents) {
          try {
            await DownloadService.startTorrentDownload(movie, torrent);
          } catch (error) {
            failed += 1;
            errors.push(error instanceof Error ? error.message : String(error));
          }
        }
      } finally {
        bulkBusyRef.current = false;
        setBulkBusy(false);
        handleToggleSelectionMode();
        const started = torrents.length - failed;
        if (failed > 0) {
          toast(
            errors.length > 0
              ? `${failed} of ${torrents.length} downloads failed · ${errors[0]}`
              : `Could not start ${failed} download${failed > 1 ? "s" : ""}.`,
            "error",
          );
        } else {
          toast(
            `${started} download${started > 1 ? "s" : ""} started`,
            "success",
          );
        }
      }
    })();
  }, [movie, selectedTorrents, handleToggleSelectionMode]);

  const canSelect = mode === "download" && movie?.mediaType === "tv";

  return (
    <SafeAreaView
      edges={["top"]}
      // A style, not only the class: with `flex-1` alone the container had no
      // height, so the source list (the only flexible child) collapsed to 0 px
      // and drew nothing, while the header above it still painted.
      style={{ flex: 1 }}
      className="bg-background"
    >
      {/* Header */}
      <View className="flex-row items-center px-4 py-3 gap-3 border-b border-border/40 bg-background">
        <HelpTouchable
          help={HELP.back}
          onPress={() => router.back()}
          className="size-10 bg-muted items-center justify-center rounded-md border border-border/10"
        >
          <Icon as={ChevronLeft} size={20} className="text-foreground" />
        </HelpTouchable>
        <View className="flex-1">
          <Text
            className="text-foreground font-bold text-[17px] leading-[24px]"
            numberOfLines={1}
          >
            {mode === "stream" ? "Choose what to watch" : "Choose a source"}
          </Text>
          {isLoading ? (
            <Skeleton className="h-[18px] w-32 rounded-md mt-0.5" />
          ) : (
            <Text
              className="text-muted-foreground text-[13px] leading-[18px]"
              numberOfLines={1}
            >
              {movie?.title ?? ""}
            </Text>
          )}
        </View>
        {canSelect && !isLoading && hasTorrents && (
          <TouchableOpacity
            accessibilityLabel="Clear season or episode"
            onPress={handleToggleSelectionMode}
            activeOpacity={0.7}
            className={`min-h-9 px-4 justify-center rounded-xs border border-border/60 ${selectionMode ? "bg-primary border-primary" : "bg-muted/50"}`}
          >
            <Text
              className={`text-[13px] leading-[18px] font-bold ${selectionMode ? "text-primary-foreground" : "text-foreground"}`}
            >
              {selectionMode ? "Done" : "Select"}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Target badge */}
      {target.season != null && (
        <View className="flex-row items-center justify-between bg-primary/10 border border-primary/20 rounded-md mx-4 mt-3 px-4 py-2.5">
          <Text className="text-primary text-[15px] leading-[22px] font-bold">
            {target.episode != null
              ? `S${target.season}E${target.episode}`
              : `Season ${target.season}`}
          </Text>
          <HelpTouchable
            help={HELP.sourcesClearTarget}
            onPress={handleClearTarget}
            hitSlop={8}
            className="p-1"
          >
            <Icon as={X} size={16} className="text-primary" />
          </HelpTouchable>
        </View>
      )}

      {/* Search + filters, in the same shape as the home search bar */}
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
          busyId={startingId}
          hasRowAction={mediaType === "tv"}
        />
      )}

      {selectionMode && selectedTorrents.length > 0 && (
        <BulkDownloadBar
          count={selectedTorrents.length}
          busy={bulkBusy}
          onSelectAll={() => selectAllVisible(visibleTorrents)}
          onClear={clearSelection}
          onDownload={handleBulkDownload}
        />
      )}
    </SafeAreaView>
  );
};

export default SourcesScreen;

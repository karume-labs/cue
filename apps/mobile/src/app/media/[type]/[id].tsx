import { useLocalSearchParams } from "expo-router";
import { Bookmark, ChevronLeft, Share2 } from "lucide-react-native";
import { useRef, useState } from "react";
import { RefreshControl, ScrollView, StatusBar, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MediaRow from "@/components/core/MediaRow";
import { Icon } from "@/components/ui/icon";
import { useCueRow } from "@/features/cues/useCues";
import {
  useMovieDetailsQuery,
  useRecommendationsQuery,
} from "@/features/discover/services/queries";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { ContinueWatchingProgress } from "@/features/media/components/ContinueWatchingProgress";
import { EpisodesSection } from "@/features/media/components/EpisodesSection";
import { MediaDetailError } from "@/features/media/components/MediaDetailError";
import { MediaDetailSkeleton } from "@/features/media/components/MediaDetailSkeleton";
import { MediaHero } from "@/features/media/components/MediaHero";
import { MediaPrimaryAction } from "@/features/media/components/MediaPrimaryAction";
import { StoredDownloadsCard } from "@/features/media/components/StoredDownloadsCard";
import { SynopsisSection } from "@/features/media/components/SynopsisSection";
import { useMediaDetailActions } from "@/features/media/hooks/useMediaDetailActions";
import { useMediaSeasons } from "@/features/media/hooks/useMediaSeasons";
import {
  cancelReleaseReminder,
  scheduleReleaseReminder,
} from "@/features/reminders/releaseReminders";
import { MessageSheet } from "@/features/shared/components/MessageSheet";
import { downloadsForMedia } from "@/features/shared/store/selectors";
import { toast } from "@/features/shared/store/toastStore";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { PRIMARY } from "@/lib/colors";
import {
  CONTINUE_WATCHING_MAX_PERCENT,
  CONTINUE_WATCHING_MIN_PERCENT,
} from "@/lib/constants";
import { useDebounceCallback } from "@/lib/hooks/useDebounceCallback";
import { router } from "@/lib/navigation";
import { mediaPath, shareMedia } from "@/lib/share";
import { ExportService } from "@/services/ExportService";
import type { MediaType } from "@/types/movie";

const MediaDetailScreen = () => {
  const { type, id } = useLocalSearchParams<{ type: string; id: string }>();
  const mediaType: MediaType =
    (Array.isArray(type) ? type[0] : type) === "tv" ? "tv" : "movie";
  const tmdbId = Number(Array.isArray(id) ? id[0] : id);
  const mediaId = `${mediaType}:${tmdbId}`;
  // The hero art runs under the status bar, so the buttons sit below the
  // inset and the screen does not paint a bar above the art.
  const insets = useSafeAreaInsets();

  const {
    data: movie,
    isLoading,
    refetch,
    isRefetching,
  } = useMovieDetailsQuery(mediaType, tmdbId);
  const { data: recommendations, isLoading: isRecsLoading } =
    useRecommendationsQuery(mediaType, tmdbId);

  // J2: Cues that share a genre with this title join "More like this".
  const moreLikeThis = useCueRow(recommendations ?? [], {
    contextGenres: movie?.genres,
    allowFinished: true,
  });
  const bookmarks = useAppStore((state) => state.bookmarks);
  const downloads = useAppStore((state) => state.downloads);
  const watchHistory = useAppStore((state) => state.watchHistory);
  const toggleBookmark = useAppStore((state) => state.toggleBookmark);
  const releaseReminders = useAppStore((state) => state.releaseReminders);
  const addReleaseReminder = useAppStore((state) => state.addReleaseReminder);
  const removeReleaseReminder = useAppStore(
    (state) => state.removeReleaseReminder,
  );
  const preferredQuality = useAppStore(
    (state) => state.settings.preferredQuality ?? "720p",
  );

  const [exportResult, setExportResult] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const exportingRef = useRef<string | null>(null);
  const [loadingEpisode, setLoadingEpisode] = useState<number | null>(null);
  const handleToggleBookmark = useDebounceCallback(() => {
    if (!movie) return;
    const wasSaved = useAppStore
      .getState()
      .bookmarks.some((item) => item.id === movie.id);
    toggleBookmark(movie);
    toast(
      wasSaved ? "Removed from your library" : "Added to your library",
      wasSaved ? "info" : "success",
      { label: "Undo", onPress: () => toggleBookmark(movie) },
    );
  }, 300);

  const {
    seasons,
    activeSeason,
    setActiveSeason,
    activeEpisodes,
    episodesLoading,
  } = useMediaSeasons({ movie, tmdbId, mediaId, watchHistory });

  const {
    isPlayLoading,
    isDownloadLoading,
    loadingDownloadEpisode,
    primaryPlayLabel,
    primaryPlayDisabled,
    playEpisodeRef,
    handlePrimaryPlay,
    handleDownloadEpisode,
    handleOpenEpisodeSources,
    handleDownloadPress,
  } = useMediaDetailActions({
    movie,
    mediaId,
    seasons,
    activeSeason,
    activeEpisodes,
    preferredQuality,
    setLoadingEpisode,
  });

  // A failed fetch must not leave the skeleton pulsing: it would promise a page
  // that is never coming. The error screen keeps the back button and the retry.
  if (isLoading) return <MediaDetailSkeleton mediaType={mediaType} />;
  if (!movie) {
    return (
      <MediaDetailError
        isRetrying={isRefetching}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }

  const isBookmarked = bookmarks.some((b) => b.id === movie.id);
  const reminderSet = Boolean(releaseReminders?.[movie.id]);

  const handleToggleReminder = async () => {
    if (reminderSet) {
      await cancelReleaseReminder(movie.id);
      removeReleaseReminder(movie.id);
      toast("Reminder removed", "info");
      return;
    }
    const result = await scheduleReleaseReminder(movie);
    if (result.ok) {
      addReleaseReminder(movie);
      toast(result.message, "success");
    } else {
      toast(result.message, "error");
    }
  };
  const mediaDownloads = downloadsForMedia(downloads, movie.id);
  const activeDownload = mediaDownloads.find(
    (download) =>
      download.state === "downloading" || download.state === "queued",
  );
  const pausedDownload = mediaDownloads.find(
    (download) => download.state === "paused",
  );
  const completeDownloads = mediaDownloads.filter(
    (download) => download.state === "complete",
  );
  const isOffline = completeDownloads.length > 0;
  const duration = movie.runtime * 60;
  const progress =
    duration > 0
      ? ((watchHistory[movie.id]?.currentTime || 0) / duration) * 100
      : 0;

  const handleExportDownload = async (downloadId: string) => {
    if (exportingRef.current) return;
    exportingRef.current = downloadId;
    setExportingId(downloadId);
    try {
      const result = await ExportService.exportDownload(downloadId);
      setExportResult({
        title: result.ok ? "Saved to device" : "Could not save",
        message: result.message,
      });
    } finally {
      exportingRef.current = null;
      setExportingId(null);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />

      <HelpTouchable
        help={HELP.back}
        onPress={() => router.back()}
        className="absolute left-4 size-10 bg-background/40 items-center justify-center rounded-md border border-border/10"
        style={{ top: insets.top + 12, zIndex: 10 }}
        hitSlop={8}
      >
        <Icon as={ChevronLeft} size={20} className="text-foreground" />
      </HelpTouchable>

      <View
        className="absolute right-4 flex-row gap-2"
        style={{ top: insets.top + 12, zIndex: 10 }}
      >
        <HelpTouchable
          help={HELP.detailShare}
          onPress={() =>
            void shareMedia({
              title: movie.title,
              path: mediaPath(
                movie.mediaType,
                movie.tmdbId,
                undefined,
                undefined,
                movie.title,
              ),
              note: movie.year ? `${movie.year}` : undefined,
            })
          }
          className="size-10 items-center justify-center rounded-md border bg-background/40 border-border/10"
          hitSlop={8}
          accessibilityLabel={`Share ${movie.title}`}
        >
          <Icon as={Share2} size={20} className="text-foreground" />
        </HelpTouchable>
        <HelpTouchable
          help={HELP.detailBookmark(isBookmarked)}
          onPress={handleToggleBookmark}
          className={`size-10 items-center justify-center rounded-md border ${isBookmarked ? "bg-primary/20 border-primary/40" : "bg-background/40 border-border/10"}`}
          hitSlop={8}
          accessibilityLabel={
            isBookmarked ? "Remove from library" : "Save to library"
          }
        >
          <Icon
            as={Bookmark}
            size={20}
            className={
              isBookmarked ? "text-primary fill-primary" : "text-foreground"
            }
          />
        </HelpTouchable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            colors={[PRIMARY]}
            tintColor={PRIMARY}
          />
        }
      >
        <MediaHero movie={movie} />

        <View className="px-5 pt-6 pb-16">
          {progress > CONTINUE_WATCHING_MIN_PERCENT &&
            progress < CONTINUE_WATCHING_MAX_PERCENT && (
              <ContinueWatchingProgress progress={progress} />
            )}

          <SynopsisSection movie={movie} />

          {movie.mediaType === "tv" && seasons.length > 0 && (
            <EpisodesSection
              movie={movie}
              seasons={seasons}
              activeSeason={activeSeason}
              episodes={activeEpisodes}
              episodesLoading={episodesLoading}
              loadingEpisode={loadingEpisode}
              loadingDownloadEpisode={loadingDownloadEpisode}
              onSelectSeason={setActiveSeason}
              onPlayEpisode={playEpisodeRef}
              onDownloadEpisode={handleDownloadEpisode}
              onOpenSources={handleOpenEpisodeSources}
            />
          )}

          {isOffline && (
            <StoredDownloadsCard
              downloads={completeDownloads}
              exportingId={exportingId}
              onExport={handleExportDownload}
            />
          )}
        </View>

        {(isRecsLoading || moreLikeThis.items.length > 0) && (
          <View className="mb-8">
            <MediaRow
              title="More Like This"
              movies={moreLikeThis.items}
              cueIds={moreLikeThis.cues}
              loading={isRecsLoading}
              onSeeAll={() =>
                router.push(`/similar/${mediaType}/${tmdbId}` as never)
              }
            />
          </View>
        )}
      </ScrollView>
      {/* The main actions stay pinned to the bottom of the screen. */}
      <View
        className="border-t border-border/40 bg-background px-5 pt-3"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        <View className="flex-row gap-3">
          <MediaPrimaryAction
            movie={movie}
            activeDownload={activeDownload}
            pausedDownload={pausedDownload}
            completeDownloads={completeDownloads}
            progress={progress}
            isPlayLoading={isPlayLoading}
            isDownloadLoading={isDownloadLoading}
            playLabel={primaryPlayLabel}
            playDisabled={primaryPlayDisabled}
            onPrimaryPlay={handlePrimaryPlay}
            onDownloadPress={handleDownloadPress}
            reminderSet={reminderSet}
            onToggleReminder={() => void handleToggleReminder()}
          />
        </View>
      </View>
      <MessageSheet
        open={exportResult != null}
        title={exportResult?.title ?? ""}
        message={exportResult?.message ?? ""}
        onOpenChange={(open) => {
          if (!open) setExportResult(null);
        }}
      />
    </View>
  );
};

export default MediaDetailScreen;

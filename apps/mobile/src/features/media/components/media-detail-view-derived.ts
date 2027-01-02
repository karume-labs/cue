import type { useMediaDetailScreenState } from "@/features/media/components/use-media-detail-screen-state";
import {
  cancelReleaseReminder,
  scheduleReleaseReminder,
} from "@/features/reminders/release-reminders";
import { downloadsForMedia } from "@/features/shared/store/selectors";
import { toast } from "@/features/shared/store/toast-store";
import { ExportService } from "@/services/export-service";

type MediaDetailState = ReturnType<typeof useMediaDetailScreenState>;

export const getMediaDetailViewDerived = (state: MediaDetailState) => {
  const {
    movie,
    bookmarks,
    likedShows,
    releaseReminders,
    addReleaseReminder,
    removeReleaseReminder,
    downloads,
    watchHistory,
    exportingRef,
    setExportingId,
    setExportResult,
    panes,
    isRecsLoading,
    moreLikeThis,
  } = state;
  if (!movie) {
    return {
      isBookmarked: false,
      isLiked: false,
      reminderSet: false,
      handleToggleReminder: async () => undefined,
      mediaDownloads: [],
      activeDownload: undefined,
      pausedDownload: undefined,
      completeDownloads: [],
      isOffline: false,
      duration: 0,
      progress: 0,
      handleExportDownload: async () => undefined,
      splitPanes: false,
    };
  }
  const isBookmarked = bookmarks.some((b) => b.id === movie.id);
  const isLiked = likedShows.some((item) => item.id === movie.id);
  const reminderSet = Boolean(releaseReminders?.[movie.id]);
  const handleToggleReminder = async () => {
    if (reminderSet) {
      await cancelReleaseReminder(movie.id);
      removeReleaseReminder(movie.id);
      toast("Reminder removed.", "info");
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
        openSettings: result.openSettings,
      });
    } finally {
      exportingRef.current = null;
      setExportingId(null);
    }
  };
  const splitPanes = panes && (isRecsLoading || moreLikeThis.items.length > 0);
  return {
    isBookmarked,
    isLiked,
    reminderSet,
    handleToggleReminder,
    mediaDownloads,
    activeDownload,
    pausedDownload,
    completeDownloads,
    isOffline,
    duration,
    progress,
    handleExportDownload,
    splitPanes,
  };
};

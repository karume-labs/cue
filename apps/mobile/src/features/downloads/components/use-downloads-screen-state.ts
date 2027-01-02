import { useCallback } from "react";
import { StyleSheet } from "react-native";
import type { DownloadsScreenProps } from "@/features/downloads/components/downloads-screen-types";
import { useDownloadsScreenStatePart2 } from "@/features/downloads/components/use-use-downloads-screen-state-part-2";
import { toast } from "@/features/shared/store/toast-store";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { DownloadService } from "@/services/downloads/download-manager";
import { ExportService } from "@/services/export-service";

// Placeholder rows drawn while a pull-to-refresh reloads the list.
export const SKELETON_ROWS = [0, 1, 2];

export const downloadTitle = (id: string) =>
  useAppStore.getState().downloads[id]?.movie.title ?? "Download";

export const pauseMovie = (id: string) => {
  DownloadService.pauseDownload(id);
  toast(`${downloadTitle(id)} paused.`);
};

export const resumeMovie = (id: string) => {
  DownloadService.resumeDownload(id);
  toast(`Resuming ${downloadTitle(id)}.`);
};

export const removeMovie = (id: string) => {
  DownloadService.cancelDownload(id);
  toast("Download removed.");
};

export type { DownloadsScreenProps } from "@/features/downloads/components/downloads-screen-types";

export const styles = StyleSheet.create({
  page: {
    flex: 1,
    paddingHorizontal: 20,
    width: "100%",
    maxWidth: 940,
    alignSelf: "center",
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
  },
});

export const useDownloadsScreenState = (props: DownloadsScreenProps) => {
  const useDownloadsScreenStatePart2Result =
    useDownloadsScreenStatePart2(props);
  const { embedded, activeDownloads, completedDownloads } =
    useDownloadsScreenStatePart2Result;
  const { index, setIndex, toggleAction } = useDownloadsScreenStatePart2Result;
  const { refreshing, exportingId, setExportingId } =
    useDownloadsScreenStatePart2Result;
  const { exportingRef, exportResult, setExportResult } =
    useDownloadsScreenStatePart2Result;
  const { highlightedId, settingsSheetRef, activeScrollRef } =
    useDownloadsScreenStatePart2Result;
  const { completedScrollRef, itemOffsets, scrollToTarget } =
    useDownloadsScreenStatePart2Result;
  const { handleRefresh, allPaused, contentBottomSpace } =
    useDownloadsScreenStatePart2Result;
  const { counterBottom, handleToggleAll } = useDownloadsScreenStatePart2Result;
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  const handleExport = useCallback(async (id: string) => {
    if (exportingRef.current) return;
    exportingRef.current = id;
    setExportingId(id);
    try {
      const result = await ExportService.exportDownload(id);
      setExportResult({
        title: result.ok ? "Saved to device" : "Could not save",
        message: result.message,
        openSettings: result.openSettings,
      });
    } finally {
      exportingRef.current = null;
      setExportingId(null);
    }
  }, []);
  return {
    activeDownloads,
    activeScrollRef,
    allPaused,
    completedDownloads,
    completedScrollRef,
    contentBottomSpace,
    counterBottom,
    embedded,
    exportResult,
    exportingId,
    handleExport,
    handleRefresh,
    handleToggleAll,
    highlightedId,
    index,
    itemOffsets,
    refreshing,
    scrollToTarget,
    setExportResult,
    setIndex,
    settingsSheetRef,
    toggleAction,
  };
};

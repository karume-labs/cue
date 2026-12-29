import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { useCallback } from "react";
import { useAdvancedSearchSettingsStatePart } from "@/features/advanced-search/components/use-advanced-search-settings-state-part";
import { deleteCatalog } from "@/features/advanced-search/index/catalog";
import { rebuildIndex } from "@/features/advanced-search/index/indexer";
import { closeVectorIndex } from "@/features/advanced-search/index/vector-store";
import { advancedSearchDownloader } from "@/features/advanced-search/model/download";
import { unloadEmbedder } from "@/features/advanced-search/model/embedder";
import { deleteModelFiles } from "@/features/advanced-search/model/paths";
import {
  checkNotificationGrant,
  dismissNotices,
} from "@/features/advanced-search/notifications";

export type { SheetView } from "@/features/advanced-search/components/advanced-search-settings-types";

export const AdvancedSearchSettingsState = () => {
  const useAdvancedSearchSettingsStatePartResult =
    useAdvancedSearchSettingsStatePart();
  const { sheetBottom, colors, status } =
    useAdvancedSearchSettingsStatePartResult;
  const { progress, bytes, totalBytes } =
    useAdvancedSearchSettingsStatePartResult;
  const { indexedCount, lastError, setStatus } =
    useAdvancedSearchSettingsStatePartResult;
  const { setIndexedCount, sheet, setSheet } =
    useAdvancedSearchSettingsStatePartResult;
  const { size, setFreed, indexing } = useAdvancedSearchSettingsStatePartResult;
  const { setIndexing, sheetRef, handleDismiss } =
    useAdvancedSearchSettingsStatePartResult;
  const { sizeLabel, rowSubtitle } = useAdvancedSearchSettingsStatePartResult;
  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
      />
    ),
    [],
  );

  const openSheet = () => {
    if (status === "READY") setSheet("manage");
    else if (status === "DOWNLOADING") setSheet("progress");
    else setSheet("intro");
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  const startDownload = useCallback(async () => {
    await checkNotificationGrant();
    setFreed(null);
    setStatus("DOWNLOADING");
    setSheet("progress");
    void advancedSearchDownloader.start();
  }, [setStatus]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  const turnOff = useCallback(async () => {
    await advancedSearchDownloader.cancel();
    await dismissNotices();
    await unloadEmbedder();
    closeVectorIndex();
    deleteCatalog();
    const bytesFreed = deleteModelFiles();
    setFreed(bytesFreed);
    setIndexedCount(0);
    setStatus("DISABLED");
    setSheet(null);
  }, [setIndexedCount, setStatus]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  const rebuild = useCallback(() => {
    if (indexing) return;
    setIndexing(true);
    void rebuildIndex().finally(() => setIndexing(false));
  }, [indexing]);
  return {
    bytes,
    colors,
    handleDismiss,
    indexedCount,
    indexing,
    lastError,
    openSheet,
    progress,
    rebuild,
    renderBackdrop,
    rowSubtitle,
    setSheet,
    sheet,
    sheetBottom,
    sheetRef,
    size,
    sizeLabel,
    startDownload,
    status,
    totalBytes,
    turnOff,
  };
};

export const useAdvancedSearchSettingsState = AdvancedSearchSettingsState;

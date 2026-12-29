import { useEffect, useMemo, useState } from "react";
import type { SheetView } from "@/features/advanced-search/components/advanced-search-settings-types";
import { subscribeIndexProgress } from "@/features/advanced-search/index/indexer";
import {
  formatModelSize,
  measureModelBytes,
} from "@/features/advanced-search/model/manifest";
import { modelBytesOnDisk } from "@/features/advanced-search/model/paths";
import { useAdvancedSearchStore } from "@/features/advanced-search/state";
import { useOverlayRegistration } from "@/lib/overlay-gate";
import { useBottomInset } from "@/lib/safe-area";
import { useControlledSheet } from "@/lib/use-controlled-sheet";
import { useThemeColors } from "@/lib/use-theme-colors";

export const useAdvancedSearchSettingsStatePart = () => {
  // The buttons clear the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const colors = useThemeColors();
  const status = useAdvancedSearchStore((state) => state.status);
  const progress = useAdvancedSearchStore((state) => state.progress);
  const bytes = useAdvancedSearchStore((state) => state.bytes);
  const totalBytes = useAdvancedSearchStore((state) => state.totalBytes);
  const indexedCount = useAdvancedSearchStore((state) => state.indexedCount);
  const lastError = useAdvancedSearchStore((state) => state.lastError);
  const setStatus = useAdvancedSearchStore((state) => state.setStatus);
  const setIndexedCount = useAdvancedSearchStore(
    (state) => state.setIndexedCount,
  );

  const [sheet, setSheet] = useState<SheetView | null>(null);
  const [size, setSize] = useState(0);
  const [freed, setFreed] = useState<number | null>(null);
  const [indexing, setIndexing] = useState(false);
  const { sheetRef, handleDismiss } = useControlledSheet(sheet !== null);
  useOverlayRegistration(sheet !== null);

  useEffect(() => {
    void measureModelBytes().then(setSize);
  }, []);

  useEffect(
    () => subscribeIndexProgress((value) => setIndexing(value.running)),
    [],
  );

  // The transfer can finish while the sheet is open, and a paused one must not
  // leave a dead progress bar behind. Both close the sheet; the row tells the
  // result.
  useEffect(() => {
    if (sheet !== "progress" && sheet !== "cancel") return;
    if (status !== "DOWNLOADING") setSheet(null);
  }, [sheet, status]);

  const percent = Math.round(progress * 100);
  const sizeLabel = useMemo(() => formatModelSize(size), [size]);

  const statusLine = () => {
    if (status === "READY") {
      return `Ready · ${formatModelSize(modelBytesOnDisk())} on this device · ${indexedCount} titles indexed${indexing ? " (building)" : ""}`;
    }
    if (status === "DOWNLOADING") {
      return `Downloading · ${percent}% · ${formatModelSize(bytes)} of ${formatModelSize(totalBytes || size)}`;
    }
    if (status === "DOWNLOAD_FAILED") {
      return `Download failed · ${lastError ?? "tap to retry"}`;
    }
    return "Off · search uses names and keywords";
  };
  const rowSubtitle =
    freed != null && status === "DISABLED"
      ? `Off · Freed ${formatModelSize(freed)} on this device`
      : statusLine();
  return {
    sheetBottom,
    colors,
    status,
    progress,
    bytes,
    totalBytes,
    indexedCount,
    lastError,
    setStatus,
    setIndexedCount,
    sheet,
    setSheet,
    size,
    setFreed,
    indexing,
    setIndexing,
    sheetRef,
    handleDismiss,
    sizeLabel,
    rowSubtitle,
  };
};

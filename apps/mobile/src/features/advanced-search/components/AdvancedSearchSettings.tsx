import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { Sparkles } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { MediaProgress } from "@/components/core/MediaProgress";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import SettingsRow from "@/features/settings/components/SettingsRow";
import { useOverlayRegistration } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
import { useControlledSheet } from "@/lib/useControlledSheet";
import { useThemeColors } from "@/lib/useThemeColors";
import { deleteCatalog } from "../index/catalog";
import { rebuildIndex, subscribeIndexProgress } from "../index/indexer";
import { closeVectorIndex } from "../index/vectorStore";
import { advancedSearchDownloader } from "../model/download";
import { unloadEmbedder } from "../model/embedder";
import { formatModelSize, measureModelBytes } from "../model/manifest";
import { deleteModelFiles, modelBytesOnDisk } from "../model/paths";
import { checkNotificationGrant, dismissNotices } from "../notifications";
import { useAdvancedSearchStore } from "../state";

type SheetView = "intro" | "manage" | "progress" | "off" | "cancel";

/**
 * The Settings row and its sheets. The row tells the truth at a glance; the
 * sheets do the two destructive-ish things: a download, and a delete.
 */
export const AdvancedSearchSettings = () => {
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

  const startDownload = useCallback(async () => {
    await checkNotificationGrant();
    setFreed(null);
    setStatus("DOWNLOADING");
    setSheet("progress");
    void advancedSearchDownloader.start();
  }, [setStatus]);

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

  const rebuild = useCallback(() => {
    if (indexing) return;
    setIndexing(true);
    void rebuildIndex().finally(() => setIndexing(false));
  }, [indexing]);

  return (
    <View>
      <SettingsRow
        icon={Sparkles}
        title="Advanced search"
        subtitle={rowSubtitle}
        expanded={sheet !== null}
        onPress={openSheet}
        accessibilityLabel={`Advanced search, ${rowSubtitle}`}
        bordered
      />

      <BottomSheetModal
        ref={sheetRef}
        enableDynamicSizing
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.popover }}
        handleIndicatorStyle={{ backgroundColor: colors.border }}
        enablePanDownToClose
        onDismiss={() => {
          handleDismiss();
          setSheet(null);
        }}
      >
        <BottomSheetView
          style={{
            paddingHorizontal: 24,
            paddingTop: 8,
            paddingBottom: sheetBottom,
          }}
        >
          {sheet === "manage" && (
            <>
              <Text className="text-[22px] leading-[28px] font-bold text-foreground">
                Advanced search
              </Text>
              <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
                Cue searches by meaning as well as names and keywords. The model
                is on this device and works offline.
              </Text>

              <View className="mt-4 rounded-md border border-border/60 bg-muted/30 p-4">
                <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
                  {indexing ? "Building the index" : "Ready · works offline"}
                </Text>
                <Text className="mt-1 text-[13px] leading-[18px] text-muted-foreground">
                  {formatModelSize(modelBytesOnDisk())} on this device ·{" "}
                  {indexedCount} titles indexed
                </Text>
              </View>

              <View className="mt-5 flex-row items-stretch gap-3 border-t border-border/40 pt-4">
                <Button
                  variant="outline"
                  className="flex-1 rounded-md"
                  onPress={() => setSheet(null)}
                >
                  <Text>Close</Text>
                </Button>
                <Button
                  className="flex-[1.5] rounded-md"
                  loading={indexing}
                  disabled={indexing}
                  onPress={rebuild}
                >
                  <Text>Rebuild index</Text>
                </Button>
              </View>
              <View className="my-3 h-px bg-border/50" />
              <Button
                variant="destructive"
                className="rounded-md"
                onPress={() => setSheet("off")}
              >
                <Text>Turn off Advanced search</Text>
              </Button>
            </>
          )}

          {sheet === "intro" && (
            <>
              <Text className="text-[22px] leading-[28px] font-bold text-foreground">
                {status === "DOWNLOAD_FAILED"
                  ? "Retry Advanced search"
                  : "Turn on Advanced search"}
              </Text>
              {status === "DOWNLOAD_FAILED" && lastError ? (
                <Text className="mt-2 text-[15px] leading-[22px] text-destructive/80">
                  {lastError}
                </Text>
              ) : null}
              <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
                It needs a one-time download of {sizeLabel}. After that it works
                offline, and nothing you type leaves this phone.
              </Text>
              <View className="mt-5 flex-row items-stretch gap-3 border-t border-border/40 pt-4">
                <Button
                  variant="outline"
                  className="flex-1 rounded-md"
                  onPress={() => setSheet(null)}
                >
                  <Text>Cancel</Text>
                </Button>
                <Button
                  className="flex-[1.5] rounded-md"
                  onPress={startDownload}
                >
                  <Text>
                    {status === "DOWNLOAD_FAILED" ? "Try again" : "Download"}
                  </Text>
                </Button>
              </View>
            </>
          )}

          {sheet === "progress" && (
            <>
              <Text className="text-[22px] leading-[28px] font-bold text-foreground">
                Downloading Advanced search
              </Text>
              <Text className="mt-1 text-[13px] leading-[18px] text-muted-foreground">
                You can close this. The download carries on, and the row above
                keeps the count.
              </Text>
              <MediaProgress
                className="mt-4"
                progress={progress}
                state="downloading"
                detail={`${formatModelSize(bytes)} of ${formatModelSize(totalBytes || size)}`}
              />
              <View className="mt-5 flex-row items-stretch gap-3 border-t border-border/40 pt-4">
                <Button
                  variant="outline"
                  className="flex-[1.5] rounded-md"
                  onPress={() => setSheet(null)}
                >
                  <Text>Close</Text>
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1 rounded-md"
                  onPress={() => setSheet("cancel")}
                >
                  <Text>Cancel download</Text>
                </Button>
              </View>
            </>
          )}

          {sheet === "cancel" && (
            <>
              <Text className="text-[22px] leading-[28px] font-bold text-foreground">
                Cancel the download?
              </Text>
              <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
                The partial file is deleted, and Advanced search stays off.
              </Text>
              <View className="mt-5 flex-row items-stretch gap-3 border-t border-border/40 pt-4">
                <Button
                  variant="outline"
                  className="flex-[1.5] rounded-md"
                  onPress={() => setSheet("progress")}
                >
                  <Text>Keep downloading</Text>
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1 rounded-md"
                  onPress={turnOff}
                >
                  <Text>Cancel download</Text>
                </Button>
              </View>
            </>
          )}

          {sheet === "off" && (
            <>
              <Text className="text-[22px] leading-[28px] font-bold text-foreground">
                Turn off Advanced search?
              </Text>
              <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
                The downloaded model is deleted from this device, and search
                goes back to names and keywords. Turning it on again means
                downloading it again.
              </Text>
              <View className="mt-5 flex-row items-stretch gap-3 border-t border-border/40 pt-4">
                <Button
                  variant="outline"
                  className="flex-[1.5] rounded-md"
                  onPress={() => setSheet("manage")}
                >
                  <Text>Keep on</Text>
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1 rounded-md"
                  onPress={turnOff}
                >
                  <Text>Turn off</Text>
                </Button>
              </View>
            </>
          )}
        </BottomSheetView>
      </BottomSheetModal>
    </View>
  );
};

export default AdvancedSearchSettings;

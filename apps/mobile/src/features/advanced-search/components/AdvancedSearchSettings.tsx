import { RefreshCw, Sparkles } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Modal, Pressable, TouchableOpacity, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { useOverlayRegistration } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
import { deleteCatalog } from "../index/catalog";
import { rebuildIndex, subscribeIndexProgress } from "../index/indexer";
import { closeVectorIndex } from "../index/vectorStore";
import { advancedSearchDownloader } from "../model/download";
import { unloadEmbedder } from "../model/embedder";
import { formatModelSize, measureModelBytes } from "../model/manifest";
import { deleteModelFiles, modelBytesOnDisk } from "../model/paths";
import {
  dismissNotices,
  requestNotificationPermission,
} from "../notifications";
import { useAdvancedSearchStore } from "../state";

type SheetView = "intro" | "progress" | "off" | "cancel";

/**
 * The Settings row and its sheets. The row tells the truth at a glance; the
 * sheets do the two destructive-ish things: a download, and a delete.
 */
export const AdvancedSearchSettings = () => {
  // The buttons clear the phone's navigation bar.
  const sheetBottom = useBottomInset();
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
    if (sheet !== "progress") return;
    if (status === "READY" || status === "DOWNLOAD_FAILED") setSheet(null);
  }, [sheet, status]);

  const on = status === "READY" || status === "DOWNLOADING";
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

  const startDownload = useCallback(async () => {
    await requestNotificationPermission();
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

  return (
    <View className="rounded-xl border border-border/60 bg-card px-4 py-3">
      <Pressable
        onPress={() => setSheet(on ? "off" : "intro")}
        accessibilityRole="button"
        accessibilityLabel={`Advanced search, ${statusLine()}`}
        className="flex-row items-center gap-3"
      >
        <View className="size-9 rounded-lg bg-primary/15 items-center justify-center">
          <Icon as={Sparkles} size={16} className="text-primary" />
        </View>
        <View className="flex-1">
          <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
            Advanced search
          </Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground">
            {statusLine()}
          </Text>
        </View>
        <Switch
          checked={on}
          onCheckedChange={(next) => {
            if (next) setSheet("intro");
            else setSheet("off");
          }}
          accessibilityLabel="Advanced search"
        />
      </Pressable>

      {status === "DOWNLOAD_FAILED" && (
        <TouchableOpacity
          onPress={() => setSheet("intro")}
          accessibilityRole="button"
          accessibilityLabel="Retry the download"
          className="mt-3 self-start rounded-md border border-border px-3 py-2"
        >
          <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
            Retry download
          </Text>
        </TouchableOpacity>
      )}

      {status === "READY" && (
        <TouchableOpacity
          onPress={() => {
            setIndexing(true);
            void rebuildIndex().finally(() => setIndexing(false));
          }}
          accessibilityRole="button"
          accessibilityLabel="Rebuild the index"
          className="mt-3 self-start flex-row items-center gap-2 rounded-md border border-border px-3 py-2"
        >
          <Icon as={RefreshCw} size={13} className="text-foreground" />
          <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
            {indexing ? "Rebuilding…" : "Rebuild index"}
          </Text>
        </TouchableOpacity>
      )}

      {freed != null && status === "DISABLED" && (
        <Text className="mt-2 text-[13px] leading-[18px] text-muted-foreground">
          Freed {formatModelSize(freed)} on this device.
        </Text>
      )}

      <Modal
        visible={sheet !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSheet(null)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View
            className="bg-card border-t border-border rounded-t-xl px-5 pt-4"
            style={{ paddingBottom: sheetBottom }}
          >
            {sheet === "intro" && (
              <>
                <Text className="text-[17px] leading-[24px] font-bold text-foreground">
                  Turn on Advanced search
                </Text>
                <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
                  It needs a one-time download of {sizeLabel}. After that it
                  works offline, and nothing you type leaves this phone.
                </Text>
                <View className="mt-5 flex-row gap-3">
                  <Button
                    variant="outline"
                    className="flex-1 min-h-11 rounded-md"
                    onPress={() => setSheet(null)}
                  >
                    <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
                      Cancel
                    </Text>
                  </Button>
                  <Button
                    className="flex-1 min-h-11 rounded-md"
                    onPress={startDownload}
                  >
                    <Text className="text-[15px] leading-[22px] font-bold text-primary-foreground">
                      Download
                    </Text>
                  </Button>
                </View>
              </>
            )}

            {sheet === "progress" && (
              <>
                <Text className="text-[17px] leading-[24px] font-bold text-foreground">
                  Downloading Advanced search
                </Text>
                <Text className="mt-1 text-[13px] leading-[18px] text-muted-foreground">
                  You can close this. The download carries on, and the row above
                  keeps the count.
                </Text>
                <View className="mt-4 h-3 rounded-full bg-muted overflow-hidden">
                  <View
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.max(2, percent)}%` }}
                  />
                </View>
                <View className="mt-2 flex-row justify-between">
                  <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
                    {percent}%
                  </Text>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    {formatModelSize(bytes)} of{" "}
                    {formatModelSize(totalBytes || size)}
                  </Text>
                </View>
                <View className="mt-5 flex-row gap-3">
                  <Button
                    variant="outline"
                    className="flex-1 min-h-11 rounded-md"
                    onPress={() => setSheet(null)}
                  >
                    <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
                      Close
                    </Text>
                  </Button>
                  <Button
                    variant="destructive"
                    className="flex-1 min-h-11 rounded-md"
                    onPress={() => setSheet("cancel")}
                  >
                    <Text className="text-[15px] leading-[22px] font-bold">
                      Cancel download
                    </Text>
                  </Button>
                </View>
              </>
            )}

            {sheet === "cancel" && (
              <>
                <Text className="text-[17px] leading-[24px] font-bold text-foreground">
                  Cancel the download?
                </Text>
                <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
                  The partial file is deleted, and Advanced search stays off.
                </Text>
                <View className="mt-5 flex-row gap-3">
                  <Button
                    variant="outline"
                    className="flex-1 min-h-11 rounded-md"
                    onPress={() => setSheet("progress")}
                  >
                    <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
                      Keep downloading
                    </Text>
                  </Button>
                  <Button
                    variant="destructive"
                    className="flex-1 min-h-11 rounded-md"
                    onPress={turnOff}
                  >
                    <Text className="text-[15px] leading-[22px] font-bold">
                      Cancel download
                    </Text>
                  </Button>
                </View>
              </>
            )}

            {sheet === "off" && (
              <>
                <Text className="text-[17px] leading-[24px] font-bold text-foreground">
                  Turn off Advanced search?
                </Text>
                <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
                  The downloaded model is deleted from this device, and search
                  goes back to names and keywords. Turning it on again means
                  downloading it again.
                </Text>
                <View className="mt-5 flex-row gap-3">
                  <Button
                    variant="outline"
                    className="flex-1 min-h-11 rounded-md"
                    onPress={() => setSheet(null)}
                  >
                    <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
                      Keep on
                    </Text>
                  </Button>
                  <Button
                    variant="destructive"
                    className="flex-1 min-h-11 rounded-md"
                    onPress={turnOff}
                  >
                    <Text className="text-[15px] leading-[22px] font-bold">
                      Turn off
                    </Text>
                  </Button>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default AdvancedSearchSettings;

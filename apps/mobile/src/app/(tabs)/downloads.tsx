import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Text } from "@/components/ui/text";
import MovieDownloadCard from "@/features/downloads/components/MovieDownloadCard";
import ToggleDownloadStatus from "@/features/downloads/components/ToggleDownloadStatus";
import { MessageSheet } from "@/features/shared/components/MessageSheet";
import { toast } from "@/features/shared/store/toastStore";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { tabBarSpace } from "@/lib/constants";
import { DownloadService } from "@/services/downloads/DownloadManager";
import { ExportService } from "@/services/ExportService";

const downloadTitle = (id: string) =>
  useAppStore.getState().downloads[id]?.movie.title ?? "Download";

const pauseMovie = (id: string) => {
  DownloadService.pauseDownload(id);
  toast(`${downloadTitle(id)} paused`);
};
const resumeMovie = (id: string) => {
  DownloadService.resumeDownload(id);
  toast(`Resuming ${downloadTitle(id)}`);
};
const removeMovie = (id: string) => {
  DownloadService.cancelDownload(id);
  toast("Download removed");
};

const DownloadsScreen = () => {
  const downloads = useAppStore((state) => state.downloads);
  const params = useLocalSearchParams<{
    downloadId?: string;
    focus?: string;
  }>();
  const targetId =
    typeof params.downloadId === "string" && params.downloadId.length > 0
      ? params.downloadId
      : undefined;
  const focus = typeof params.focus === "string" ? params.focus : undefined;

  const downloadsArray = Object.values(downloads);
  const activeDownloads = downloadsArray.filter((d) => d.state !== "complete");
  const completedDownloads = downloadsArray.filter(
    (d) => d.state === "complete",
  );
  const targetExists = targetId ? downloads[targetId] != null : false;

  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const [toggleAction, setToggleAction] = useState<"pause" | "resume" | null>(
    null,
  );
  const [refreshing, setRefreshing] = useState(false);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const exportingRef = useRef<string | null>(null);
  const [exportResult, setExportResult] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const activeScrollRef = useRef<ScrollView>(null);
  const completedScrollRef = useRef<ScrollView>(null);
  const itemOffsets = useRef<Record<string, number>>({});
  const scrolledFor = useRef<string | null>(null);

  const scrollToTarget = useCallback(
    (id: string) => {
      void focus;
      if (id !== targetId || scrolledFor.current === id) return;
      const y = itemOffsets.current[id];
      if (y == null) return;
      const isComplete =
        useAppStore.getState().downloads[id]?.state === "complete";
      if (index !== (isComplete ? 1 : 0)) return;
      const listRef = isComplete
        ? completedScrollRef.current
        : activeScrollRef.current;
      if (!listRef) return;
      scrolledFor.current = id;
      requestAnimationFrame(() => {
        listRef.scrollTo({ y: Math.max(0, y - 12), animated: true });
      });
    },
    // focus is a per-tap nonce: a second tap on the same item scrolls again.
    [index, targetId, focus],
  );

  // A notification tap carries the download id. Land on the tab that holds it
  // (active or completed) and briefly mark the row so it is easy to spot.
  useEffect(() => {
    void focus;
    if (!targetId || !targetExists) {
      setHighlightedId(null);
      return;
    }
    const state = useAppStore.getState().downloads[targetId]?.state;
    setIndex(state === "complete" ? 1 : 0);
    setHighlightedId(targetId);
    scrolledFor.current = null;
    const timer = setTimeout(() => setHighlightedId(null), 4000);
    return () => clearTimeout(timer);
  }, [targetId, targetExists, focus]);

  useEffect(() => {
    if (targetId && targetExists) scrollToTarget(targetId);
  }, [scrollToTarget, targetExists, targetId]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await DownloadService.reconcileDownloads();
    } finally {
      setRefreshing(false);
    }
  };

  const allPaused =
    activeDownloads.length > 0 &&
    activeDownloads.every((d) => d.state === "paused");

  const contentBottomSpace = tabBarSpace(insets.bottom);

  const handleToggleAll = async () => {
    if (toggleAction) return;
    const action = allPaused ? "resume" : "pause";
    setToggleAction(action);
    try {
      if (action === "resume") {
        await DownloadService.resumeAllDownloads();
      } else {
        await DownloadService.pauseAllDownloads();
      }
    } finally {
      setToggleAction(null);
    }
  };

  const handleExport = useCallback(async (id: string) => {
    if (exportingRef.current) return;
    exportingRef.current = id;
    setExportingId(id);
    try {
      const result = await ExportService.exportDownload(id);
      setExportResult({
        title: result.ok ? "Saved to device" : "Could not save",
        message: result.message,
      });
    } finally {
      exportingRef.current = null;
      setExportingId(null);
    }
  }, []);

  return (
    <SafeAreaView
      edges={["top"]}
      className="flex-1 bg-background"
      style={{ flex: 1 }}
    >
      {/* Two plain lists with a state switch instead of a native pager: the
          pager mounted two scenes and could delay the first paint of the
          nested Downloads screen. */}
      <View className="flex-row items-center gap-2 px-5 mb-2">
        <View className="flex-1">
          <Tabs
            value={index === 0 ? "active" : "completed"}
            onValueChange={(value) => setIndex(value === "completed" ? 1 : 0)}
            className="w-full"
          >
            <TabsList className="w-full">
              <TabsTrigger value="active" className="flex-1">
                <Text className="text-[15px] leading-[22px] font-medium">
                  Active ({activeDownloads.length})
                </Text>
              </TabsTrigger>
              <TabsTrigger value="completed" className="flex-1">
                <Text className="text-[15px] leading-[22px] font-medium">
                  Completed ({completedDownloads.length})
                </Text>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </View>
        {index === 0 && activeDownloads.length > 0 && (
          <ToggleDownloadStatus
            isAllPaused={toggleAction ? toggleAction === "resume" : allPaused}
            busy={toggleAction !== null}
            onToggle={handleToggleAll}
          />
        )}
      </View>
      {index === 0 ? (
        <View style={styles.page}>
          {activeDownloads.length > 0 ? (
            <ScrollView
              ref={activeScrollRef}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                />
              }
            >
              {activeDownloads.map((d) => (
                <View
                  key={d.id}
                  onLayout={(event) => {
                    itemOffsets.current[d.id] = event.nativeEvent.layout.y;
                    scrollToTarget(d.id);
                  }}
                >
                  <MovieDownloadCard
                    download={d}
                    highlighted={highlightedId === d.id}
                    onPause={pauseMovie}
                    onResume={resumeMovie}
                    onRemove={removeMovie}
                  />
                </View>
              ))}
              <View style={{ height: contentBottomSpace }} />
            </ScrollView>
          ) : (
            <View style={styles.empty}>
              <Text className="text-muted-foreground">No active downloads</Text>
            </View>
          )}
        </View>
      ) : (
        <View style={styles.page}>
          {completedDownloads.length > 0 ? (
            <ScrollView
              ref={completedScrollRef}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                />
              }
            >
              {completedDownloads.map((d) => (
                <View
                  key={d.id}
                  onLayout={(event) => {
                    itemOffsets.current[d.id] = event.nativeEvent.layout.y;
                    scrollToTarget(d.id);
                  }}
                >
                  <MovieDownloadCard
                    download={d}
                    highlighted={highlightedId === d.id}
                    onExport={handleExport}
                    exporting={exportingId === d.id}
                    onRemove={removeMovie}
                  />
                </View>
              ))}
              <View style={{ height: contentBottomSpace }} />
            </ScrollView>
          ) : (
            <View style={styles.empty}>
              <Text className="text-muted-foreground">
                No completed downloads
              </Text>
            </View>
          )}
        </View>
      )}
      <MessageSheet
        open={exportResult != null}
        title={exportResult?.title ?? ""}
        message={exportResult?.message ?? ""}
        onOpenChange={(open) => {
          if (!open) setExportResult(null);
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  page: {
    flex: 1,
    paddingHorizontal: 20,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
  },
});

export default DownloadsScreen;

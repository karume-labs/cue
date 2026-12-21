import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { TabView } from "react-native-tab-view";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Text } from "@/components/ui/text";
import MovieDownloadCard from "@/features/downloads/components/MovieDownloadCard";
import ToggleDownloadStatus from "@/features/downloads/components/ToggleDownloadStatus";
import { MessageSheet } from "@/features/shared/components/MessageSheet";
import { useAppStore } from "@/features/shared/store/useAppStore";
import {
  FLOATING_BUTTON_GAP,
  FLOATING_BUTTON_HEIGHT,
  tabBarSpace,
} from "@/lib/constants";
import { DownloadService } from "@/services/downloads/DownloadManager";
import { ExportService } from "@/services/ExportService";

const useDownloadActions = () => {
  return {
    pauseMovie: (id: string) => DownloadService.pauseDownload(id),
    resumeMovie: (id: string) => DownloadService.resumeDownload(id),
    removeMovie: (id: string) => DownloadService.cancelDownload(id),
    pauseAll: () => DownloadService.pauseAllDownloads(),
    resumeAll: () => DownloadService.resumeAllDownloads(),
  };
};

type Route = { key: string; title: string };

interface DownloadsScreenProps {
  /** Extra room from the tab bar when another floating button sits below this one. */
  bottomOffset?: number;
}

const DownloadsScreen = ({ bottomOffset = 0 }: DownloadsScreenProps) => {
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

  const { pauseMovie, resumeMovie, removeMovie, pauseAll, resumeAll } =
    useDownloadActions();

  const layout = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const [toggleAction, setToggleAction] = useState<"pause" | "resume" | null>(
    null,
  );
  const [refreshing, setRefreshing] = useState(false);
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

  const routes: Route[] = [
    { key: "active", title: `Active (${activeDownloads.length})` },
    { key: "completed", title: `Completed (${completedDownloads.length})` },
  ];

  const allPaused =
    activeDownloads.length > 0 &&
    activeDownloads.every((d) => d.state === "paused");

  const fabBottom = tabBarSpace(insets.bottom) + bottomOffset;
  const contentBottomSpace =
    fabBottom + FLOATING_BUTTON_HEIGHT + FLOATING_BUTTON_GAP;

  const handleToggleAll = async () => {
    if (toggleAction) return;
    const action = allPaused ? "resume" : "pause";
    setToggleAction(action);
    try {
      if (action === "resume") {
        await resumeAll();
      } else {
        await pauseAll();
      }
    } finally {
      setToggleAction(null);
    }
  };

  const handleRemove = async (id: string) => {
    await removeMovie(id);
  };

  const handleExport = async (id: string) => {
    const result = await ExportService.exportDownload(id);
    setExportResult({
      title: result.ok ? "Saved to device" : "Could not save",
      message: result.message,
    });
  };

  const renderScene = ({ route }: { route: Route }) => {
    if (route.key === "active") {
      return (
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
                    onPause={() => pauseMovie(d.id)}
                    onResume={() => resumeMovie(d.id)}
                    onRemove={() => handleRemove(d.id)}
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
      );
    }

    return (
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
                  onExport={() => handleExport(d.id)}
                  onRemove={() => handleRemove(d.id)}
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
    );
  };

  return (
    <SafeAreaView
      edges={["top"]}
      className="flex-1 bg-background"
      style={{ flex: 1 }}
    >
      <TabView
        navigationState={{ index, routes }}
        renderScene={renderScene}
        onIndexChange={setIndex}
        initialLayout={{ width: layout.width }}
        renderTabBar={({ navigationState, jumpTo }) => (
          <Tabs
            value={navigationState.routes[navigationState.index].key}
            onValueChange={jumpTo}
            className="px-5 mb-2"
          >
            <TabsList className="w-full">
              {navigationState.routes.map((route) => (
                <TabsTrigger
                  key={route.key}
                  value={route.key}
                  className="flex-1"
                >
                  <Text className="text-[15px] leading-[22px] font-medium">
                    {route.title}
                  </Text>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}
      />
      {index === 0 && activeDownloads.length > 0 && (
        <ToggleDownloadStatus
          isAllPaused={toggleAction ? toggleAction === "resume" : allPaused}
          busy={toggleAction !== null}
          onToggle={handleToggleAll}
          bottom={fabBottom}
        />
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

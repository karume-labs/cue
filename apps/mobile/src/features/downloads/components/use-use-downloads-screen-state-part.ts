import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { useResponsive } from "@/lib/responsive";

export const useDownloadsScreenStatePart = () => {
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
  const { sideRail } = useResponsive();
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
    openSettings?: boolean;
  } | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const settingsSheetRef = useRef<BottomSheetModal>(null);
  const activeScrollRef = useRef<ScrollViewInstance>(null);
  const completedScrollRef = useRef<ScrollViewInstance>(null);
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
    // The row flashes three times (about 2.1 s); the mark clears right after.
    const timer = setTimeout(() => setHighlightedId(null), 2300);
    return () => clearTimeout(timer);
  }, [targetId, targetExists, focus]);

  useEffect(() => {
    if (targetId && targetExists) scrollToTarget(targetId);
  }, [scrollToTarget, targetExists, targetId]);

  // The counter FAB on the Library side opens the list on Active, even when
  // this screen was last left on Completed.
  return {
    activeDownloads,
    completedDownloads,
    insets,
    sideRail,
    index,
    setIndex,
    toggleAction,
    setToggleAction,
    refreshing,
    setRefreshing,
    exportingId,
    setExportingId,
    exportingRef,
    exportResult,
    setExportResult,
    highlightedId,
    settingsSheetRef,
    activeScrollRef,
    completedScrollRef,
    itemOffsets,
    scrollToTarget,
  };
};

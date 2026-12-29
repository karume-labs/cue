import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { selectDownloadStatesSignature } from "@/features/shared/store/selectors";
import { useAppStore } from "@/features/shared/store/use-app-store";
import type { FilterState } from "@/lib/filtering";
import { applyFilters, DEFAULT_FILTERS } from "@/lib/filtering";
import { notifyOpening } from "@/lib/navigation-toast";
import { useResponsive } from "@/lib/responsive";
import { DownloadService } from "@/services/downloads/download-manager";

export const useLibraryScreenStatePart = () => {
  const insets = useSafeAreaInsets();
  const { sideRail } = useResponsive();
  const bookmarks = useAppStore((state) => state.bookmarks);
  // Only the download states matter here; progress and speed change every
  // second while a download runs and must not re-render this screen.
  const downloadsSignature = useAppStore(selectDownloadStatesSignature);
  const activeDownloads = useAppStore((state) => {
    let count = 0;
    for (const key in state.downloads) {
      // Same rule as the Active tab on the Downloads screen: anything that is
      // not complete is still an active download (queued, downloading, paused).
      if (state.downloads[key].state !== "complete") {
        count += 1;
      }
    }
    return count;
  });
  const params = useLocalSearchParams<{
    tab?: string;
    downloadId?: string;
    focus?: string;
  }>();
  const [segment, setSegment] = useState<"library" | "downloads">(
    params.tab === "downloads" ? "downloads" : "library",
  );
  // Downloads mounts on the first visit and then stays mounted (hidden) so
  // every later switch is instant and keeps its scroll and tab state.
  const [downloadsMounted, setDownloadsMounted] = useState(
    params.tab === "downloads",
  );
  const [showActiveRequest, setShowActiveRequest] = useState(0);
  const [openSettingsRequest, setOpenSettingsRequest] = useState(0);

  // A download notification lands on this tab with tab=downloads. Show the
  // Downloads view even when the tab was already open on its library side. The
  // key includes the tap nonce, so a second notification opens the view again.
  const downloadsRequestKey =
    params.tab === "downloads"
      ? `${params.downloadId ?? ""}:${params.focus ?? ""}`
      : "";
  useEffect(() => {
    if (!downloadsRequestKey) return;
    setDownloadsMounted(true);
    setSegment("downloads");
  }, [downloadsRequestKey]);
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await DownloadService.reconcileDownloads();
    } finally {
      setRefreshing(false);
    }
  };

  const movies = useMemo(() => {
    void downloadsSignature;
    return applyFilters(bookmarks, filters, useAppStore.getState().downloads);
  }, [bookmarks, filters, downloadsSignature]);

  const toggleSegment = () => {
    if (segment === "library") {
      setDownloadsMounted(true);
      setSegment("downloads");
      notifyOpening("Downloads");
    } else {
      setSegment("library");
      notifyOpening("Library");
    }
  };
  const openActiveDownloads = () => {
    setDownloadsMounted(true);
    setSegment("downloads");
    notifyOpening("Downloads");
    setShowActiveRequest((value) => value + 1);
  };
  return {
    insets,
    sideRail,
    activeDownloads,
    segment,
    downloadsMounted,
    showActiveRequest,
    openSettingsRequest,
    setOpenSettingsRequest,
    refreshing,
    setFilters,
    handleRefresh,
    movies,
    toggleSegment,
    openActiveDownloads,
  };
};

import { useEffect } from "react";
import type { DownloadsScreenProps } from "@/features/downloads/components/downloads-screen-types";
import { useDownloadsScreenStatePart } from "@/features/downloads/components/use-use-downloads-screen-state-part";
import { tabBarSpace, tabContentBottom } from "@/lib/constants";
import { DownloadService } from "@/services/downloads/download-manager";

export const useDownloadsScreenStatePart2 = (props: DownloadsScreenProps) => {
  const {
    embedded = false,
    showActiveRequest = 0,
    openSettingsRequest = 0,
  } = props;
  const useDownloadsScreenStatePartResult = useDownloadsScreenStatePart();
  const { activeDownloads, completedDownloads, insets } =
    useDownloadsScreenStatePartResult;
  const { sideRail, index, setIndex } = useDownloadsScreenStatePartResult;
  const { toggleAction, setToggleAction, refreshing } =
    useDownloadsScreenStatePartResult;
  const { setRefreshing, exportingId, setExportingId } =
    useDownloadsScreenStatePartResult;
  const { exportingRef, exportResult, setExportResult } =
    useDownloadsScreenStatePartResult;
  const { highlightedId, settingsSheetRef, activeScrollRef } =
    useDownloadsScreenStatePartResult;
  const { completedScrollRef, itemOffsets, scrollToTarget } =
    useDownloadsScreenStatePartResult;
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  useEffect(() => {
    if (!showActiveRequest) return;
    setIndex(0);
    requestAnimationFrame(() => {
      activeScrollRef.current?.scrollTo({ y: 0, animated: true });
    });
  }, [showActiveRequest]);

  // The Library header owns the settings button while this screen is embedded,
  // so the header icons stay in the same places on both segments.
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  useEffect(() => {
    if (!openSettingsRequest) return;
    settingsSheetRef.current?.present();
  }, [openSettingsRequest]);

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

  // Air under the list so the last row scrolls above the floating tab bar. The
  // counter floats inside the screen, so it sits just above the bar too.
  const contentBottomSpace = tabContentBottom(insets.bottom, sideRail);
  const counterBottom = tabBarSpace(insets.bottom, sideRail);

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
  return {
    embedded,
    activeDownloads,
    completedDownloads,
    index,
    setIndex,
    toggleAction,
    refreshing,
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
    handleRefresh,
    allPaused,
    contentBottomSpace,
    counterBottom,
    handleToggleAll,
  };
};

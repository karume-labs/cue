import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { useCallback, useMemo, useRef, useState } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { useSettings } from "@/features/settings/contexts/SettingsProvider";
import { selectCompletedDownloadsSignature } from "@/features/shared/store/selectors";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { router } from "@/lib/navigation";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";

export const GB = 1024 * 1024 * 1024;

export const StorageManagerState = () => {
  const { storageInfo } = useSettings();
  const completedSignature = useAppStore(selectCompletedDownloadsSignature);
  const sheetRef = useRef<BottomSheetModal>(null);
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const snapPoints = useSheetSnapPoints("55%");
  const [sheetOpen, setSheetOpen] = useState(false);

  const { totalMoviesSizeGB, downloadedCount } = useMemo(() => {
    void completedSignature;
    const completed = Object.values(useAppStore.getState().downloads).filter(
      (d) => d.state === "complete",
    );
    const bytes = completed.reduce((acc, d) => acc + (d.totalBytes ?? 0), 0);
    return { totalMoviesSizeGB: bytes / GB, downloadedCount: completed.length };
    // completedSignature changes only when a download completes or is removed.
  }, [completedSignature]);
  const otherUsedGB = Math.max(0, storageInfo.usedGB - totalMoviesSizeGB);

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
    setSheetOpen(true);
    sheetRef.current?.present();
  };

  const openStorageScreen = () => {
    setSheetOpen(false);
    sheetRef.current?.dismiss();
    router.push("/(tabs)/settings/storage");
  };

  const subtitle = `${downloadedCount} ${downloadedCount === 1 ? "download" : "downloads"} · ${storageInfo.usedGB.toFixed(1)} GB of ${storageInfo.totalGB.toFixed(1)} GB used`;
  return {
    colors,
    openSheet,
    openStorageScreen,
    otherUsedGB,
    renderBackdrop,
    setSheetOpen,
    sheetBottom,
    sheetOpen,
    sheetRef,
    snapPoints,
    storageInfo,
    subtitle,
    totalMoviesSizeGB,
  };
};

export const useStorageManagerState = StorageManagerState;

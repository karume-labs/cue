import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { useCallback, useRef, useState } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";
import {
  ensureCueDirectory,
  getCueDirectoryPath,
  getMediaDirectoryPath,
} from "@/services/storage-location";

export const INTERNAL_LABEL = "App internal storage (deleted on uninstall)";

export const DownloadStorageState = () => {
  const sheetRef = useRef<BottomSheetModal>(null);
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const snapPoints = useSheetSnapPoints("55%");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [cuePath, setCuePath] = useState<string | null>(
    () => getCueDirectoryPath() ?? null,
  );
  const [error, setError] = useState<string | null>(null);

  const mediaPath = getMediaDirectoryPath();
  const locationLabel = mediaPath ?? INTERNAL_LABEL;
  const isShared = Boolean(mediaPath);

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
    const existing = getCueDirectoryPath();
    setCuePath(existing ?? null);
    setError(null);
    setSheetOpen(true);
    sheetRef.current?.present();
    if (!existing) {
      void ensureCueDirectory()
        .then((path) => setCuePath(path))
        .catch((err) => {
          setError(
            err instanceof Error ? err.message : "Could not set up the folder.",
          );
        });
    }
  };
  return {
    colors,
    cuePath,
    error,
    isShared,
    locationLabel,
    openSheet,
    renderBackdrop,
    setSheetOpen,
    sheetBottom,
    sheetOpen,
    sheetRef,
    snapPoints,
  };
};

export const useDownloadStorageState = DownloadStorageState;

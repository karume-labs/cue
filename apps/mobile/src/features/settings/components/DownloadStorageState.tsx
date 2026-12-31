import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { useCallback, useRef, useState } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { useTimedNotice } from "@/lib/hooks/use-timed-notice";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";
import {
  getCueDirectoryPath,
  getMediaDirectoryPath,
  setCueDirectory,
} from "@/services/storage-location";
import TorrentDaemon from "~/modules/torrent-daemon";

export const INTERNAL_LABEL = "App internal storage (deleted on uninstall)";

export const DownloadStorageState = () => {
  const sheetRef = useRef<BottomSheetModal>(null);
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const snapPoints = useSheetSnapPoints("55%");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cuePath, setCuePath] = useState<string | null>(
    () => getCueDirectoryPath() ?? null,
  );
  // A failure stays until the next try, so it is never missed. A success and a
  // cancelled picker are said in the timed note instead.
  const [error, setError] = useState<string | null>(null);
  const { notice, showNotice, clearNotice } = useTimedNotice();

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
    setCuePath(getCueDirectoryPath() ?? null);
    setError(null);
    clearNotice();
    setSheetOpen(true);
    sheetRef.current?.present();
  };

  const handleChooseFolder = async () => {
    setBusy(true);
    setError(null);
    clearNotice();
    try {
      const result = await TorrentDaemon.pickStorageDirectory();
      const path = result?.path;
      if (!path) {
        // Nothing failed: the user closed the picker. Say so in plain text and
        // let the line clear itself after a few seconds.
        showNotice("Folder selection cancelled.");
        return;
      }
      await setCueDirectory(path);
      setCuePath(getCueDirectoryPath() ?? path);
      showNotice(
        "Cue folder set. media/, moments/, photos/ and backups/ are ready.",
        "success",
      );
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not choose folder.",
      );
    } finally {
      setBusy(false);
    }
  };
  return {
    busy,
    colors,
    cuePath,
    error,
    handleChooseFolder,
    isShared,
    locationLabel,
    notice,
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

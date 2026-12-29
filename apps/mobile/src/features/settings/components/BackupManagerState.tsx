import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { useCallback, useRef, useState } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { useTimedNotice } from "@/lib/hooks/use-timed-notice";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";
import {
  BackupService,
  getBackupDirectoryPath,
  getLastBackupDate,
} from "@/services/backup-service";

export type Action = "folder" | "export" | "import";

export const formatDate = (iso: string): string => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      });
};

export const BackupManagerState = () => {
  const sheetRef = useRef<BottomSheetModal>(null);
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const snapPoints = useSheetSnapPoints("65%");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [busy, setBusy] = useState<Action | null>(null);
  // A failure stays until the next try. A success and a cancelled picker are
  // said in the timed note instead, so the section never keeps an old line.
  const [error, setError] = useState<string | null>(null);
  const [backupDir, setBackupDir] = useState<string | null>(() =>
    getBackupDirectoryPath(),
  );
  const [lastBackup, setLastBackup] = useState<string | null>(() =>
    getLastBackupDate(),
  );
  const { notice, showNotice, clearNotice } = useTimedNotice();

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
    setBackupDir(getBackupDirectoryPath());
    setLastBackup(getLastBackupDate());
    setError(null);
    clearNotice();
    setSheetOpen(true);
    sheetRef.current?.present();
  };

  const run = useCallback(
    async (action: Action) => {
      setBusy(action);
      setError(null);
      clearNotice();
      if (action === "folder") {
        const path = await BackupService.pickBackupDirectory();
        setBusy(null);
        if (!path) {
          // Nothing failed: the user closed the picker. Plain text, gone in a few
          // seconds, instead of a red error that stays.
          showNotice("Folder selection cancelled.");
          return;
        }
        setBackupDir(path);
        showNotice(
          "Cue folder set. Automatic backups now go to backups/ inside it.",
          "success",
        );
        return;
      }
      const outcome =
        action === "export"
          ? await BackupService.exportBackup()
          : await BackupService.importBackup();
      if (outcome.ok) {
        if (action === "export") {
          setBackupDir(getBackupDirectoryPath());
          setLastBackup(getLastBackupDate());
        }
        showNotice(outcome.text, "success");
      } else if (outcome.cancelled) {
        // The user closed the picker. Say it plainly and let it clear.
        showNotice(outcome.text);
      } else {
        setError(outcome.text);
      }
      setBusy(null);
    },
    [clearNotice, showNotice],
  );

  const subtitle = backupDir
    ? lastBackup
      ? `Automatic backup on · Last backed up ${formatDate(lastBackup)}`
      : "Automatic backup on · No backup yet"
    : "Automatic backup off · Choose your Cue folder";
  return {
    backupDir,
    busy,
    colors,
    error,
    lastBackup,
    notice,
    openSheet,
    renderBackdrop,
    run,
    setSheetOpen,
    sheetBottom,
    sheetOpen,
    sheetRef,
    snapPoints,
    subtitle,
  };
};

export const useBackupManagerState = BackupManagerState;

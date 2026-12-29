import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import type { ForwardedRef } from "react";
import { useCallback } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { useStickyActiveList } from "@/components/ui/StickyActiveItem";
import { cancelReleaseReminder } from "@/features/reminders/release-reminders";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";
import { DownloadService } from "@/services/downloads/download-manager";

export const MODES = [
  {
    value: "batch" as const,
    label: "All at once",
    hint: "Every download runs together and shares the connection.",
  },
  {
    value: "oneAtATime" as const,
    label: "One at a time",
    hint: "Downloads wait in a queue and run one after another.",
  },
];

export const manualDateLabel = (isoDate: string): string => {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export const DownloadSettingsSheetState = (
  _: unknown,
  ref: ForwardedRef<BottomSheetModal>,
) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const downloadMode = useAppStore(
    (state) => state.settings.downloadMode ?? "batch",
  );
  const updateSettings = useAppStore((state) => state.updateSettings);
  const reminders = useAppStore((state) => state.releaseReminders ?? {});
  const removeReleaseReminder = useAppStore(
    (state) => state.removeReleaseReminder,
  );
  const reminderList = Object.values(reminders);
  const snapPoints = useSheetSnapPoints("60%");
  // The download mode in use stays in view while the sheet scrolls.
  const sticky = useStickyActiveList("vertical", { surface: "popover" });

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

  const chooseMode = (mode: "batch" | "oneAtATime") => {
    updateSettings({ downloadMode: mode });
    // Applies the new mode to rows already saved: queued rows start at once
    // for "All at once", and extras pause for "One at a time".
    void DownloadService.enforceDownloadMode();
  };

  const removeReminder = async (movieId: string) => {
    await cancelReleaseReminder(movieId);
    removeReleaseReminder(movieId);
  };
  return {
    chooseMode,
    colors,
    downloadMode,
    ref,
    reminderList,
    removeReminder,
    renderBackdrop,
    sheetBottom,
    snapPoints,
    sticky,
  };
};

export const useDownloadSettingsSheetState = DownloadSettingsSheetState;

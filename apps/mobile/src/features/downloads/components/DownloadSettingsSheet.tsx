import { forwardRef } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { DownloadSettingsSheetContent } from "@/features/downloads/components/DownloadSettingsSheetContent";
import { useDownloadSettingsSheetState } from "@/features/downloads/components/DownloadSettingsSheetState";

// Download settings, opened from the Downloads screen: how many downloads run
// together, and the release reminders saved from unreleased titles.
export const DownloadSettingsSheet = forwardRef<BottomSheetModal>((_, ref) => {
  const state = useDownloadSettingsSheetState(_, ref);
  return <DownloadSettingsSheetContent state={state} />;
});

DownloadSettingsSheet.displayName = "DownloadSettingsSheet";

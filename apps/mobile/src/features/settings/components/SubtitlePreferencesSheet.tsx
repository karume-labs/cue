import { forwardRef } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { SubtitlePreferencesSheetContent } from "@/features/settings/components/SubtitlePreferencesSheetContent";
import {
  type SubtitlePreferencesSheetProps,
  useSubtitlePreferencesSheetState,
} from "@/features/settings/components/SubtitlePreferencesSheetState";

export { BACKGROUND_OPACITIES } from "@/features/settings/components/SubtitlePreferencesSheetState";

export const SubtitlePreferencesSheet = forwardRef<
  BottomSheetModal,
  SubtitlePreferencesSheetProps
>((props, ref) => {
  const state = useSubtitlePreferencesSheetState(props, ref);
  return <SubtitlePreferencesSheetContent state={state} />;
});

SubtitlePreferencesSheet.displayName = "SubtitlePreferencesSheet";

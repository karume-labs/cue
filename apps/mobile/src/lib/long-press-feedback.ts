import * as Haptics from "expo-haptics";
import { toast } from "@/features/shared/store/toast-store";
import { useAppStore } from "@/features/shared/store/use-app-store";

// A long press on an icon-only control shows its name and gives a short
// vibration, so the user knows what the control does. The Show helpers setting
// in Settings turns these hints off.
export const showLongPressHint = (label: string) => {
  if (useAppStore.getState().settings.helpersEnabled === false) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  toast(label);
};

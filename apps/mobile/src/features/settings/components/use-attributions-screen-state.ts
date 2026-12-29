import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCreditsStore } from "@/features/credits/credits-store";
import { useAppStore } from "@/features/shared/store/use-app-store";

export const useAttributionsScreenState = () => {
  const insets = useSafeAreaInsets();
  const settings = useAppStore((state) => state.settings);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const list = useCreditsStore((state) => state.list);
  const setList = useCreditsStore((state) => state.setList);
  const dismissed = useCreditsStore((state) => state.dismissed);
  const resetDismissals = useCreditsStore((state) => state.resetDismissals);
  const debugResetCaps = useCreditsStore((state) => state.debugResetCaps);
  const enabled = settings.creditsEnabled ?? true;
  // The studio card is this page itself, so it is not one of the other
  // projects in the list.
  const projects = list.items.filter((item) => item.category !== "studio");

  const dismissedCount = Object.values(dismissed).filter(
    (until) => until > Date.now(),
  ).length;
  return {
    debugResetCaps,
    dismissedCount,
    enabled,
    insets,
    projects,
    resetDismissals,
    setList,
    updateSettings,
  };
};

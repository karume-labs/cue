import { StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { showLongPressHint } from "@/lib/long-press-feedback";
import { SIDE_RAIL_WIDTH, useResponsive } from "@/lib/responsive";
import { useThemeColors } from "@/lib/use-theme-colors";

const TAB_LABELS: Record<string, string> = {
  discover: "Home",
  library: "Library",
  moments: "Moments",
  settings: "Settings",
};

interface TabListenersProps {
  route: { name: string };
}

// A long press on a tab shows its label and gives a short vibration. The bar
// has icons only, so this tells the user which tab is under their finger.
export const announceTabLabel = (routeName: string) => {
  const label = TAB_LABELS[routeName];
  if (!label) return;
  showLongPressHint(label);
};

export const tabLongPressListeners = ({ route }: TabListenersProps) => ({
  tabLongPress: () => announceTabLabel(route.name),
});

// The slot only positions the bar: the bar itself keeps its own absolute
// placement and margins from screenOptions.
export const styles = StyleSheet.create({
  // The slot floats over the screen so content shows behind the pill. Screens
  // add `tabContentBottom` so the last item still scrolls above the bar.
  tabBarSlot: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    zIndex: 30,
  },
  sideRailSlot: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: SIDE_RAIL_WIDTH,
    justifyContent: "center",
    zIndex: 30,
  },
});

export const TabLayoutState = () => {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { sideRail } = useResponsive();
  return { colors, insets, sideRail };
};

export const useTabLayoutState = TabLayoutState;

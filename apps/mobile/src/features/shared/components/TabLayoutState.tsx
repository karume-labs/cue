import { StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { notifyOpening } from "@/lib/navigation-toast";
import { SIDE_RAIL_WIDTH, useResponsive } from "@/lib/responsive";
import { useThemeColors } from "@/lib/use-theme-colors";

const TAB_DESTINATIONS: Record<string, string> = {
  discover: "Home",
  library: "Library",
  clips: "Clips",
  settings: "Settings",
};

interface TabListenersProps {
  route: { name: string };
  navigation: { isFocused: () => boolean };
}

// Every tab button - the bottom bar and the side rail - announces its screen.
export const tabPressListeners = ({
  route,
  navigation,
}: TabListenersProps) => ({
  tabPress: () => {
    if (navigation.isFocused()) return;
    const destination = TAB_DESTINATIONS[route.name];
    if (destination) notifyOpening(destination);
  },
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

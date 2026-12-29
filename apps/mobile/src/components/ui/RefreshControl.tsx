import {
  RefreshControl as NativeRefreshControl,
  type RefreshControlProps as NativeRefreshControlProps,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PRIMARY } from "@/lib/colors";

// Air between the top cutout and the spinner when the scroll view runs to the
// top edge of the window.
const TOP_GAP = 8;

interface RefreshControlProps {
  refreshing: boolean;
  onRefresh: NonNullable<NativeRefreshControlProps["onRefresh"]>;
  /**
   * True when a header or SafeAreaView already starts the scroll view below
   * the top cutout. Otherwise the spinner moves below the cutout.
   */
  belowSafeArea?: boolean;
}

// One pull-to-refresh look for the whole app: same colour, and the spinner
// always clears the camera cutout when the scroll view starts at the window
// edge.
export const RefreshControl = ({
  refreshing,
  onRefresh,
  belowSafeArea = false,
}: RefreshControlProps) => {
  const insets = useSafeAreaInsets();
  const progressViewOffset = belowSafeArea ? 0 : insets.top + TOP_GAP;
  return (
    <NativeRefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      colors={[PRIMARY]}
      tintColor={PRIMARY}
      progressViewOffset={progressViewOffset}
    />
  );
};

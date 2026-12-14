import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * The room a bottom edge needs: the height of the phone's bar (a navigation bar
 * or a gesture handle) plus a normal gap. Content that ends at the bottom of the
 * screen uses it, so the last row or button is never hidden by that bar.
 */
export const useBottomInset = (gap = 24): number => {
  const insets = useSafeAreaInsets();
  return insets.bottom + gap;
};

export default useBottomInset;

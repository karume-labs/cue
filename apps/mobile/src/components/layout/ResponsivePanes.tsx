import type React from "react";
import type { ReactNode, RefObject } from "react";
import {
  ScrollView,
  type ScrollViewInstance,
  type ScrollViewProps,
  StyleSheet,
  View,
} from "react-native";
import type { SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnimatedScrollEndView } from "@/components/layout/AnimatedScrollEndView";
import { ScrollEndView } from "@/components/layout/ScrollEndView";
import { RefreshControl } from "@/components/ui/RefreshControl";
import { useResponsive } from "@/lib/responsive";
import { useThemeColors } from "@/lib/use-theme-colors";

// Width of the secondary pane when the two sit side by side.
export const SIDE_PANE_WIDTH = 380;

interface ResponsivePanesProps {
  /** The main content: what the screen is about. */
  main: ReactNode;
  /** Related content: lists, details, recommendations. */
  side?: ReactNode;
  /** Scroll props for the main pane (on narrow screens, for the one scroll). */
  mainScrollProps?: ScrollViewProps;
  mainRef?: RefObject<ScrollViewInstance | null>;
  /** Writes the main scroll offset on the UI thread for sticky headers. */
  mainScrollOffset?: SharedValue<number>;
  /** Plain-number scroll callback for JS work beside the UI offset. */
  onMainScroll?: (offsetY: number, viewHeight: number) => void;
  /** Width of the secondary pane when the two sit side by side. */
  sideWidth?: number;
  /** Padding at the bottom of the scroll content. */
  bottomPadding?: number;
  mainContentStyle?: ScrollViewProps["contentContainerStyle"];
  sideContentStyle?: ScrollViewProps["contentContainerStyle"];
  refreshing?: boolean;
  onRefresh?: () => void;
}

// One layout rule for wide screens: on expanded windows the main content and
// the related content sit side by side as two panes that scroll on their own,
// the way a tablet video app does. When the window is narrower, or too short
// to give each pane room (a phone on its side), both stack in one scrolling
// column exactly like a phone.
export const ResponsivePanes: React.FC<ResponsivePanesProps> = ({
  main,
  side,
  mainScrollProps,
  mainRef,
  mainScrollOffset,
  onMainScroll,
  sideWidth = SIDE_PANE_WIDTH,
  bottomPadding = 24,
  mainContentStyle,
  sideContentStyle,
  refreshing,
  onRefresh,
}) => {
  const { panes } = useResponsive();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const split = panes && side != null;
  const refreshControl = onRefresh ? (
    <RefreshControl refreshing={refreshing ?? false} onRefresh={onRefresh} />
  ) : undefined;
  const scrollProps = {
    ref: mainRef,
    showsVerticalScrollIndicator: false,
    style: styles.main,
    contentContainerStyle: [{ paddingBottom: bottomPadding }, mainContentStyle],
    refreshControl,
    ...mainScrollProps,
  };
  const renderMain = (children: ReactNode) =>
    mainScrollOffset && onMainScroll ? (
      <AnimatedScrollEndView
        {...scrollProps}
        scrollOffset={mainScrollOffset}
        onScrollOffset={onMainScroll}
      >
        {children}
      </AnimatedScrollEndView>
    ) : (
      <ScrollEndView {...scrollProps}>{children}</ScrollEndView>
    );

  if (!split) {
    return renderMain(
      <>
        {main}
        {side}
      </>,
    );
  }

  return (
    <View style={styles.row}>
      {renderMain(main)}
      <View
        style={[
          styles.side,
          {
            width: sideWidth,
            borderLeftColor: colors.border,
          },
        ]}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            {
              paddingTop: insets.top + 12,
              paddingBottom: bottomPadding,
            },
            sideContentStyle,
          ]}
        >
          {side}
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: "row" },
  main: { flex: 1 },
  side: { flexShrink: 0, borderLeftWidth: StyleSheet.hairlineWidth },
});

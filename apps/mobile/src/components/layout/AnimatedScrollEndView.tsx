import { forwardRef, useCallback } from "react";
import {
  Platform,
  type ScrollViewInstance,
  type ScrollViewProps,
} from "react-native";
import Animated, {
  type SharedValue,
  useAnimatedScrollHandler,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import {
  ScrollEndProvider,
  useScrollEndSignal,
} from "@/components/layout/ScrollEndView";

interface AnimatedScrollEndViewProps extends Omit<ScrollViewProps, "onScroll"> {
  /** Shared scroll offset written on the UI thread for sticky headers. */
  scrollOffset: SharedValue<number>;
  /** Plain-number scroll callback for JS work beside the UI offset. */
  onScrollOffset?: (offsetY: number, viewHeight: number) => void;
}

const AnimatedReportedScrollView = forwardRef<
  ScrollViewInstance,
  AnimatedScrollEndViewProps
>(({ scrollOffset, onScrollOffset, scrollEventThrottle, ...rest }, ref) => {
  const signal = useScrollEndSignal();
  const handleScrollOnJS = useCallback(
    (offsetY: number, contentHeight: number, viewHeight: number) => {
      signal?.emit({
        distanceFromEnd: contentHeight - offsetY - viewHeight,
        viewHeight,
      });
      onScrollOffset?.(offsetY, viewHeight);
    },
    [onScrollOffset, signal],
  );
  const handleScroll = useAnimatedScrollHandler(
    {
      onScroll: (event) => {
        "worklet";
        scrollOffset.value = event.contentOffset.y;
        scheduleOnRN(
          handleScrollOnJS,
          event.contentOffset.y,
          event.contentSize.height,
          event.layoutMeasurement.height,
        );
      },
    },
    Platform.OS === "web" ? [handleScrollOnJS, scrollOffset] : undefined,
  );
  return (
    <Animated.ScrollView
      ref={ref}
      scrollEventThrottle={scrollEventThrottle ?? 16}
      {...rest}
      onScroll={handleScroll}
    />
  );
});
AnimatedReportedScrollView.displayName = "AnimatedReportedScrollView";

export const AnimatedScrollEndView = forwardRef<
  ScrollViewInstance,
  AnimatedScrollEndViewProps
>((props, ref) => (
  <ScrollEndProvider>
    <AnimatedReportedScrollView ref={ref} {...props} />
  </ScrollEndProvider>
));
AnimatedScrollEndView.displayName = "AnimatedScrollEndView";

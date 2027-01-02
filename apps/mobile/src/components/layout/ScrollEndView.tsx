import {
  createContext,
  forwardRef,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  type ScrollViewInstance,
  type ScrollViewProps,
} from "react-native";

// Seamless lists: a section inside a scroll view asks for more rows when the
// reader gets close to the end of the page. The scroll view reports how far it
// is from the end on every scroll, and the sections under it decide what to
// load. The threshold uses the same scale as FlatList's onEndReachedThreshold.

interface ScrollEndReading {
  /** Space between the end of the content and the bottom of the view. */
  distanceFromEnd: number;
  /** Height of the visible scroll area. */
  viewHeight: number;
}

type ScrollEndListener = (reading: ScrollEndReading) => void;

interface ScrollEndSignal {
  emit: (reading: ScrollEndReading) => void;
  subscribe: (listener: ScrollEndListener) => () => void;
}

const ScrollEndContext = createContext<ScrollEndSignal | null>(null);

interface ScrollEndProviderProps {
  children: ReactNode;
}

export const ScrollEndProvider = ({ children }: ScrollEndProviderProps) => {
  const listeners = useRef(new Set<ScrollEndListener>());
  const signal = useMemo<ScrollEndSignal>(
    () => ({
      emit: (reading) => {
        for (const listener of listeners.current) listener(reading);
      },
      subscribe: (listener) => {
        listeners.current.add(listener);
        return () => {
          listeners.current.delete(listener);
        };
      },
    }),
    [],
  );
  return (
    <ScrollEndContext.Provider value={signal}>
      {children}
    </ScrollEndContext.Provider>
  );
};

export const useScrollEndSignal = () => useContext(ScrollEndContext);

const ReportedScrollView = forwardRef<ScrollViewInstance, ScrollViewProps>(
  ({ onScroll, scrollEventThrottle, ...rest }, ref) => {
    const signal = useContext(ScrollEndContext);
    const handleScroll = useCallback(
      (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const { contentOffset, contentSize, layoutMeasurement } =
          event.nativeEvent;
        signal?.emit({
          distanceFromEnd:
            contentSize.height - contentOffset.y - layoutMeasurement.height,
          viewHeight: layoutMeasurement.height,
        });
        if (typeof onScroll === "function") onScroll(event);
      },
      [onScroll, signal],
    );
    return (
      <ScrollView
        ref={ref}
        scrollEventThrottle={scrollEventThrottle ?? 16}
        {...rest}
        onScroll={handleScroll}
      />
    );
  },
);
ReportedScrollView.displayName = "ReportedScrollView";

/**
 * A ScrollView that reports how far the reader is from the end. Use it where a
 * list inside the page loads more rows as the reader scrolls (see
 * useLoadMoreOnScrollEnd). Other scroll handlers on the same view keep working.
 */
export const ScrollEndView = forwardRef<ScrollViewInstance, ScrollViewProps>(
  ({ onScroll, ...rest }, ref) => (
    <ScrollEndProvider>
      <ReportedScrollView ref={ref} onScroll={onScroll} {...rest} />
    </ScrollEndProvider>
  ),
);
ScrollEndView.displayName = "ScrollEndView";

/**
 * Calls loadMore when the reader scrolls close to the end of the nearest
 * ScrollEndView. threshold is a share of the visible height, like FlatList's
 * onEndReachedThreshold (0.5 means half a screen before the end).
 */
export const useLoadMoreOnScrollEnd = (
  enabled: boolean,
  loadMore: () => void,
  threshold = 0.5,
) => {
  const signal = useContext(ScrollEndContext);
  const loadMoreRef = useRef(loadMore);
  loadMoreRef.current = loadMore;
  useEffect(() => {
    if (!signal || !enabled) return;
    return signal.subscribe(({ distanceFromEnd, viewHeight }) => {
      if (distanceFromEnd <= viewHeight * threshold) loadMoreRef.current();
    });
  }, [signal, enabled, threshold]);
};

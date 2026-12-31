import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { FlatList, View } from "react-native";
import { PreciseSeekPlayhead } from "@/features/player/components/PreciseSeekPlayhead";
import { PreciseSeekThumb } from "@/features/player/components/PreciseSeekThumb";
import type { usePreciseSeek } from "@/features/player/hooks/use-precise-seek";
import {
  CELL_WIDTH,
  cellCountFor,
  LOAD_WINDOW_CELLS,
  offsetForTime,
  STEP_SECONDS,
  timeForOffset,
} from "@/features/player/lib/precise-seek-math";
import type { TimelineMark } from "@/features/player/lib/timeline-marks";

export interface PreciseSeekStripHandle {
  scrollToTime: (time: number, animated: boolean) => void;
}

interface PreciseSeekStripProps {
  precise: ReturnType<typeof usePreciseSeek>;
  marks: TimelineMark[];
  thumbnailSource?: string | null;
  duration: number;
  width: number;
}

// Horizontal filmstrip with a fixed centre playhead. Thumbnails near the
// centre load lazily; moments show as pins with a highlighted range.
export const PreciseSeekStrip = forwardRef<
  PreciseSeekStripHandle,
  PreciseSeekStripProps
>(({ precise, marks, thumbnailSource, duration, width }, ref) => {
  const listRef = useRef<FlatList<number>>(null);
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.round(precise.selectedTime / STEP_SECONDS),
  );
  const cells = useMemo(
    () => Array.from({ length: cellCountFor(duration) }, (_, index) => index),
    [duration],
  );
  const pad = Math.max(0, width / 2 - CELL_WIDTH / 2);
  const selectedRef = useRef(precise.selectedTime);
  selectedRef.current = precise.selectedTime;

  const scrollToTime = (time: number, animated: boolean) => {
    listRef.current?.scrollToOffset({
      offset: offsetForTime(time, duration),
      animated,
    });
  };
  useImperativeHandle(ref, () => ({ scrollToTime }));

  // Centre the strip on the selected time when it opens and after rotation.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only open and width trigger a recentre; selected time is read from the ref.
  useEffect(() => {
    if (!precise.isOpen) return;
    const frame = requestAnimationFrame(() =>
      listRef.current?.scrollToOffset({
        offset: offsetForTime(selectedRef.current, duration),
        animated: false,
      }),
    );
    return () => cancelAnimationFrame(frame);
  }, [precise.isOpen, width, duration]);
  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const time = timeForOffset(event.nativeEvent.contentOffset.x, duration);
    precise.scrubFilmstrip(time);
    const nextIndex = Math.round(time / STEP_SECONDS);
    setActiveIndex((prev) => (prev === nextIndex ? prev : nextIndex));
  };
  const handlePress = (time: number) => {
    precise.seekTo(time);
    scrollToTime(time, !precise.reduceMotion);
  };
  const handleAccessibleAction = (actionName: string) => {
    const delta =
      actionName === "increment"
        ? precise.stepSeconds
        : actionName === "decrement"
          ? -precise.stepSeconds
          : 0;
    if (!delta) return;
    precise.stepBy(delta);
    const next = Math.min(
      Math.max(precise.selectedTime + delta, 0),
      Math.max(duration, 0),
    );
    scrollToTime(next, false);
  };
  return (
    <View style={{ flex: 1 }}>
      <FlatList
        ref={listRef}
        horizontal
        data={cells}
        keyExtractor={(item) => String(item)}
        renderItem={({ item }) => (
          <PreciseSeekThumb
            index={item}
            time={Math.min(item * STEP_SECONDS, duration)}
            duration={duration}
            active={item === activeIndex}
            shouldLoad={Math.abs(item - activeIndex) <= LOAD_WINDOW_CELLS}
            thumbnailSource={thumbnailSource}
            marks={marks}
            onPress={handlePress}
          />
        )}
        contentContainerStyle={{ paddingHorizontal: pad }}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={handleScroll}
        onContentSizeChange={() => {
          if (precise.isOpen) scrollToTime(selectedRef.current, false);
        }}
        initialNumToRender={8}
        maxToRenderPerBatch={6}
        windowSize={5}
        extraData={activeIndex}
        accessibilityRole="adjustable"
        accessibilityLabel="Precise seek filmstrip"
        accessibilityValue={{
          min: 0,
          max: Math.round(duration),
          now: Math.round(precise.selectedTime),
        }}
        accessibilityActions={[
          { name: "increment", label: "Forward one second" },
          { name: "decrement", label: "Backward one second" },
        ]}
        onAccessibilityAction={(event) =>
          handleAccessibleAction(event.nativeEvent.actionName)
        }
      />
      <PreciseSeekPlayhead width={width} />
    </View>
  );
});
PreciseSeekStrip.displayName = "PreciseSeekStrip";

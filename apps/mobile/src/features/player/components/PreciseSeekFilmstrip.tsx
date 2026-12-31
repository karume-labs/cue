import { useMemo, useRef } from "react";
import { Animated } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PreciseSeekHeader } from "@/features/player/components/PreciseSeekHeader";
import {
  PreciseSeekStrip,
  type PreciseSeekStripHandle,
} from "@/features/player/components/PreciseSeekStrip";
import type { usePreciseSeek } from "@/features/player/hooks/use-precise-seek";
import {
  clampTime,
  SWIPE_CLOSE_PX,
  SWIPE_CLOSE_VELOCITY,
} from "@/features/player/lib/precise-seek-math";
import type { TimelineMark } from "@/features/player/lib/timeline-marks";
import { FOREGROUND, SHADOW, withAlpha } from "@/lib/colors";

interface PreciseSeekFilmstripProps {
  precise: ReturnType<typeof usePreciseSeek>;
  shift: Animated.Value;
  marks: TimelineMark[];
  thumbnailSource?: string | null;
  duration: number;
  width: number;
  stripHeight: number;
}

// Bottom strip that slides in with the shared shift value. It scrolls with
// the finger while pulling, then accepts horizontal scrolling and a downward
// swipe to dismiss.
export const PreciseSeekFilmstrip: React.FC<PreciseSeekFilmstripProps> = ({
  precise,
  shift,
  marks,
  thumbnailSource,
  duration,
  width,
  stripHeight,
}) => {
  const insets = useSafeAreaInsets();
  const stripRef = useRef<PreciseSeekStripHandle>(null);
  const swipeY = useRef(new Animated.Value(0)).current;
  const latest = useRef(precise);
  latest.current = precise;

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY(12)
        .failOffsetX([-40, 40])
        .onUpdate((event) => {
          swipeY.setValue(Math.max(0, event.translationY));
        })
        .onEnd((event) => {
          if (
            event.translationY > SWIPE_CLOSE_PX ||
            event.velocityY > SWIPE_CLOSE_VELOCITY
          ) {
            latest.current.close();
          }
          Animated.spring(swipeY, {
            toValue: 0,
            useNativeDriver: true,
            damping: 22,
            stiffness: 220,
          }).start();
        })
        .runOnJS(true),
    [swipeY],
  );

  const panelTranslate = shift.interpolate({
    inputRange: [-stripHeight, 0],
    outputRange: [0, stripHeight],
    extrapolate: "clamp",
  });
  const opacity = shift.interpolate({
    inputRange: [-stripHeight, 0],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });
  const translateY = Animated.add(panelTranslate, swipeY);

  const handleStep = (deltaSeconds: number) => {
    const next = clampTime(precise.selectedTime + deltaSeconds, duration);
    precise.stepBy(deltaSeconds);
    stripRef.current?.scrollToTime(next, !precise.reduceMotion);
  };
  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        pointerEvents={precise.isOpen ? "auto" : "none"}
        accessibilityViewIsModal={precise.isOpen}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: stripHeight,
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 6),
          backgroundColor: SHADOW,
          borderTopWidth: 1,
          borderTopColor: withAlpha(FOREGROUND, 0.12),
          opacity,
          transform: [{ translateY }],
          zIndex: 50,
          elevation: 50,
        }}
      >
        <PreciseSeekHeader precise={precise} onStep={handleStep} />
        <PreciseSeekStrip
          ref={stripRef}
          precise={precise}
          marks={marks}
          thumbnailSource={thumbnailSource}
          duration={duration}
          width={width}
        />
      </Animated.View>
    </GestureDetector>
  );
};

import { useEffect, useMemo, useRef } from "react";
import { Animated, Easing } from "react-native";

const PULSE_RISE_MS = 280;
const PULSE_FALL_MS = 420;
const PULSE_MS = PULSE_RISE_MS + PULSE_FALL_MS;
const PULSES = 3;
const FLASH_MS = PULSE_MS * PULSES;
const PEAK_OPACITY = 0.14;

// The three pulses live in one interpolation curve: for each pulse the value
// rises to the peak, then falls back to clear. One timing animation runs the
// whole curve on the native driver.
const FLASH_INPUT_RANGE: number[] = [];
const FLASH_OUTPUT_RANGE: number[] = [];
for (let pulse = 0; pulse < PULSES; pulse++) {
  FLASH_INPUT_RANGE.push(pulse, pulse + PULSE_RISE_MS / PULSE_MS);
  FLASH_OUTPUT_RANGE.push(0, PEAK_OPACITY);
}
FLASH_INPUT_RANGE.push(PULSES);
FLASH_OUTPUT_RANGE.push(0);

// If the end event is late or lost (for example the UI thread was busy, or
// the app went to the background), clear the mark after this long anyway.
const FLASH_FALLBACK_MS = FLASH_MS * 2;

interface PulseFlashProps {
  /** Called once when the three pulses end. */
  onEnd?: () => void;
  className?: string;
}

// A soft flash over the parent view: the tint fades in and out three times.
// This is the mark a deep link or a notification tap leaves on a row.
//
// The flash is one timing animation on the native driver, with the three
// pulses in the interpolation. An Animated.loop(Animated.sequence(...)) cannot
// use the native driver for the loop: it waits for a JS callback after every
// fade and starts the next one from JS. When the JS thread is busy (many
// episode rows mounting at once) the tint froze at full, and the old 2.3 s
// highlight timer then cut the rest of the pulses.
export const PulseFlash = ({ onEnd, className }: PulseFlashProps) => {
  const flash = useRef(new Animated.Value(0)).current;
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;
  const opacity = useMemo(
    () =>
      flash.interpolate({
        inputRange: FLASH_INPUT_RANGE,
        outputRange: FLASH_OUTPUT_RANGE,
      }),
    [flash],
  );

  useEffect(() => {
    let ended = false;
    const finish = () => {
      if (ended) return;
      ended = true;
      onEndRef.current?.();
    };
    const animation = Animated.timing(flash, {
      toValue: PULSES,
      duration: FLASH_MS,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished) finish();
    });
    const fallback = setTimeout(finish, FLASH_FALLBACK_MS);
    return () => {
      clearTimeout(fallback);
      animation.stop();
    };
  }, [flash]);

  return (
    <Animated.View
      pointerEvents="none"
      className={className}
      style={{ opacity }}
    />
  );
};

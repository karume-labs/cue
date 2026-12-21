import { useEffect, useRef, useState } from "react";
import { Animated } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CreditLine } from "@/features/credits/components/CreditLine";
import { useCredit } from "@/features/credits/gate";

/** How long a pause must last, untouched, before a credit may appear. */
const QUIET_PAUSE_MS = 5000;

interface PausedCreditProps {
  /** The video is paused, not ended, and not casting. */
  paused: boolean;
  /** Last time the user touched the screen. */
  touchedAt: number;
}

// A small credit in the top corner of a paused video, after five quiet seconds.
// It sits in the safe area where the hidden controls would not cover the
// picture's subtitles, and any touch or a resume takes it away at once.
export const PausedCredit: React.FC<PausedCreditProps> = ({
  paused,
  touchedAt,
}) => {
  const insets = useSafeAreaInsets();
  const [quiet, setQuiet] = useState(false);
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!paused) {
      setQuiet(false);
      return;
    }
    const wait = Math.max(0, QUIET_PAUSE_MS - (Date.now() - touchedAt));
    const timer = setTimeout(() => setQuiet(true), wait);
    return () => {
      clearTimeout(timer);
      setQuiet(false);
    };
  }, [paused, touchedAt]);

  const { item, dismiss } = useCredit("player_paused", paused && quiet);

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: item ? 1 : 0,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, [item, opacity]);

  if (!item) return null;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={{
        opacity,
        position: "absolute",
        top: insets.top + 16,
        right: 16,
        maxWidth: 280,
        zIndex: 20,
      }}
    >
      <CreditLine item={item} onDismiss={dismiss} onVideo />
    </Animated.View>
  );
};

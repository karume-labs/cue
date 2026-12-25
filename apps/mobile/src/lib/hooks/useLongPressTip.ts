import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useRef, useState } from "react";

/** How long a long-press label stays on screen. */
const TIP_MS = 1600;

/**
 * A short label shown after a long press on an icon-only control. The label
 * is a hint, not a state, and clears itself after a moment.
 */
export const useLongPressTip = (durationMs = TIP_MS) => {
  const [tip, setTip] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTip = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setTip(null);
  }, []);

  const showTip = useCallback(
    (label: string) => {
      if (timer.current) clearTimeout(timer.current);
      // A small vibration at the moment the label appears, so a long press is
      // felt as well as seen.
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setTip(label);
      timer.current = setTimeout(() => {
        timer.current = null;
        setTip(null);
      }, durationMs);
    },
    [durationMs],
  );

  useEffect(() => clearTip, [clearTip]);

  return { tip, showTip, clearTip };
};

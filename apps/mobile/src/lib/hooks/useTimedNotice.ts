import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing } from "react-native";

/** Colour of a timed note: a plain remark, or a confirmation. */
export type NoticeTone = "info" | "success";

export interface Notice {
  text: string;
  tone: NoticeTone;
}

/**
 * A short message that clears itself: a cancelled picker, a folder that is now
 * set. Nothing here is an error, so none of it should stay on screen.
 */
export const useTimedNotice = (durationMs = 4000) => {
  const [notice, setNotice] = useState<Notice | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progress = useRef(new Animated.Value(0)).current;

  const clearNotice = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    progress.stopAnimation();
    setNotice(null);
  }, [progress]);

  const showNotice = useCallback(
    (text: string, tone: NoticeTone = "info") => {
      if (timer.current) clearTimeout(timer.current);
      progress.stopAnimation();
      progress.setValue(1);
      setNotice({ text, tone });
      Animated.timing(progress, {
        toValue: 0,
        duration: durationMs,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start();
      timer.current = setTimeout(() => {
        timer.current = null;
        setNotice(null);
      }, durationMs);
    },
    [durationMs, progress],
  );

  useEffect(() => clearNotice, [clearNotice]);
  useEffect(() => () => progress.stopAnimation(), [progress]);

  return { notice, showNotice, clearNotice, progress };
};

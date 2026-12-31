import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

// Tracks the system "Remove animations" setting, so every new player motion
// snaps into place instead of sliding or looping.
export const useReducedMotion = () => {
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (alive) setReduceMotion(value);
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (value) => {
        if (alive) setReduceMotion(value);
      },
    );
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);
  return reduceMotion;
};

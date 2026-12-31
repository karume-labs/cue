import { useSegments } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, useWindowDimensions } from "react-native";
import { useThemeColors } from "@/lib/use-theme-colors";

// How long the system rotation gets to finish before the new layout fades in.
const ROTATE_SETTLE_MS = 340;
const FADE_MS = 180;

// Android resizes the window during a rotation, so the old layout is squeezed
// through the new shape while every screen reflows. A cover in the app
// background hides that squeeze; once the rotation settles the new layout
// fades in over it. The player handles its own rotation with a black gate.
export const OrientationFade: React.FC = () => {
  const { width, height } = useWindowDimensions();
  const colors = useThemeColors();
  const segments = useSegments();
  const inPlayer = segments[0] === "player";
  const isLandscape = width > height;
  const wasLandscapeRef = useRef(isLandscape);
  const justRotated = wasLandscapeRef.current !== isLandscape && !inPlayer;
  const opacity = useRef(new Animated.Value(0)).current;
  const [covering, setCovering] = useState(false);

  useEffect(() => {
    if (wasLandscapeRef.current === isLandscape) return;
    wasLandscapeRef.current = isLandscape;
    if (inPlayer) return;
    opacity.stopAnimation();
    opacity.setValue(1);
    setCovering(true);
  }, [isLandscape, inPlayer, opacity]);

  useEffect(() => {
    if (!covering || inPlayer) return;
    const timer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: FADE_MS,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setCovering(false);
      });
    }, ROTATE_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [covering, inPlayer, opacity]);

  // Cover on the very first rotated frame, before the new layout paints.
  if (inPlayer || (!covering && !justRotated)) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: colors.background,
        opacity: justRotated ? 1 : opacity,
        zIndex: 2000,
        elevation: 2000,
      }}
    />
  );
};

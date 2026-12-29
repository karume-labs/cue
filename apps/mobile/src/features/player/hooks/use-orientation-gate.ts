import { useEffect, useState } from "react";
import { useWindowDimensions } from "react-native";

export const useOrientationGate = () => {
  // Hide the player UI until the window is landscape, so the spinner never
  // shows in portrait during the turn. The timeout is a fallback for a device
  // that cannot rotate: the player still opens in portrait after a short wait.
  // The Video layer stays mounted behind the black screen so PiP can start
  // during the wait.
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const [orientationReady, setOrientationReady] = useState(isLandscape);
  useEffect(() => {
    if (orientationReady || isLandscape) {
      setOrientationReady(true);
      return;
    }
    const timer = setTimeout(() => setOrientationReady(true), 900);
    return () => clearTimeout(timer);
  }, [isLandscape, orientationReady]);
  return { orientationReady, setOrientationReady };
};

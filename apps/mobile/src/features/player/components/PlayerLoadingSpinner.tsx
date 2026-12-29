import { useEffect, useRef } from "react";
import { Animated, Easing } from "react-native";
import { PRIMARY, withAlpha } from "@/lib/colors";

const SIZE = 60;
const THICKNESS = 6;
const TRACK = withAlpha(PRIMARY, 0.22);

// A thick ring in the middle of the loading backdrop. The system spinner is
// too thin over poster art, so the player draws its own ring.
export const PlayerLoadingSpinner: React.FC = () => {
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 850,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <Animated.View
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={{
        width: SIZE,
        height: SIZE,
        borderRadius: SIZE / 2,
        borderWidth: THICKNESS,
        borderColor: TRACK,
        borderTopColor: PRIMARY,
        borderRightColor: PRIMARY,
        transform: [{ rotate }],
      }}
    />
  );
};

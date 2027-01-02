import * as React from "react";
import { Animated, Easing, View, type ViewInstance } from "react-native";
import { cn } from "@/lib/utils";

const duration = 1000;

// The pulse is the only thing that moves. Colour, size and radius sit on a
// plain View: an animated view can drop the className it is given, and every
// placeholder then came out with no shape at all. React Native's own Animated
// API is used instead of Reanimated: Reanimated throws and spams stack traces
// when skeleton nodes unmount in a screen with SVG icons, which froze the
// season screen on Android.
const Skeleton: React.FC<
  React.ComponentProps<typeof View> & React.RefAttributes<ViewInstance>
> = ({ className, style, ...props }) => {
  const opacity = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.6,
          duration,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View style={{ opacity }}>
      <View
        className={cn("bg-muted rounded-md", className)}
        style={style}
        {...props}
      />
    </Animated.View>
  );
};

export { Skeleton };

import { ChevronUp } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { Animated, Easing, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { useReducedMotion } from "@/features/player/hooks/use-reduced-motion";

interface PreciseSeekHintProps {
  visible: boolean;
  bottom: number;
}

// Small pill shown while scrubbing. A chevron glides upward and fades on a
// soft loop, telling the user they can pull up for precise seeking.
export const PreciseSeekHint: React.FC<PreciseSeekHintProps> = ({
  visible,
  bottom,
}) => {
  const reduceMotion = useReducedMotion();
  const glide = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible || reduceMotion) {
      glide.stopAnimation();
      glide.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(glide, {
        toValue: 1,
        duration: 1200,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
      glide.setValue(0);
    };
  }, [visible, reduceMotion, glide]);
  if (!visible) return null;
  const translateY = reduceMotion
    ? 0
    : glide.interpolate({ inputRange: [0, 1], outputRange: [4, -6] });
  const opacity = reduceMotion
    ? 1
    : glide.interpolate({
        inputRange: [0, 0.25, 0.75, 1],
        outputRange: [0, 1, 1, 0],
      });
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom,
        alignItems: "center",
        zIndex: 40,
        elevation: 40,
      }}
    >
      <View
        className="flex-row items-center rounded-full border border-white/15 bg-black/80 px-3 py-1.5"
        style={{ gap: 6 }}
        accessibilityLiveRegion="polite"
        accessibilityRole="text"
      >
        <Text className="text-white text-[12px] leading-[16px] font-semibold">
          Pull up for precise seeking
        </Text>
        <Animated.View style={{ transform: [{ translateY }], opacity }}>
          <Icon as={ChevronUp} size={15} className="text-white" />
        </Animated.View>
      </View>
    </View>
  );
};

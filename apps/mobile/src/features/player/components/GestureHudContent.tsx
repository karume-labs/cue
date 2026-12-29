import { Animated, View } from "react-native";
import { GestureHudContentPart2 } from "@/features/player/components/GestureHudContentPart2";
import type { useGestureHudState } from "@/features/player/components/use-gesture-hud-state";
import {
  CARD_RADIUS,
  EDGE_GAP,
  HUD_HEIGHT,
  HUD_WIDTH,
} from "@/features/player/components/use-gesture-hud-state";
import { SHADOW } from "@/lib/colors";

interface GestureHudContentProps {
  state: ReturnType<typeof useGestureHudState>;
}

export const GestureHudContent = ({ state }: GestureHudContentProps) => {
  const { anim, colors, insets, isBrightness, visible } = state;
  return (
    <Animated.View
      pointerEvents={visible ? "auto" : "none"}
      style={{
        position: "absolute",
        top: "50%",
        width: HUD_WIDTH,
        height: HUD_HEIGHT,
        marginTop: -HUD_HEIGHT / 2,
        ...(isBrightness
          ? { right: EDGE_GAP + insets.right }
          : { left: EDGE_GAP + insets.left }),
        opacity: anim,
        transform: [
          {
            translateX: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [isBrightness ? 12 : -12, 0],
            }),
          },
          {
            scale: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.94, 1],
            }),
          },
        ],
        zIndex: 20,
      }}
    >
      <View
        style={{
          width: HUD_WIDTH,
          height: HUD_HEIGHT,
          alignItems: "center",
          paddingVertical: 10,
          borderRadius: CARD_RADIUS,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.card,
          shadowColor: SHADOW,
          shadowOpacity: 0.3,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 8,
        }}
      >
        <GestureHudContentPart2 state={state} />
      </View>
    </Animated.View>
  );
};

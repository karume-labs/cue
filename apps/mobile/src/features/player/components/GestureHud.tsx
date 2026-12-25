import * as Brightness from "expo-brightness";
import {
  Sun,
  SunDim,
  SunMedium,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react-native";
import { useEffect, useRef } from "react";
import { Animated, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { VolumeManager } from "react-native-volume-manager";
import { Icon } from "@/components/ui/icon";
import { PRIMARY } from "@/lib/colors";

export type GestureHudSide = "brightness" | "volume";

interface GestureHudProps {
  side: GestureHudSide;
  percent: number;
  visible: boolean;
  onPercentChange?: (percent: number) => void;
  onInteract?: () => void;
}

const BAR_HEIGHT = 200;
// Slimmer than before so the bar sits lightly over the film.
const BAR_WIDTH = 34;
// Above 100% the bar is in volume boost: a deeper purple marks the extra range.
const BOOST_COLOR = "#7C3AED";

const iconForLevel = (side: GestureHudSide, percent: number): typeof Sun => {
  if (side === "brightness") {
    if (percent <= 5) return SunDim;
    if (percent <= 66) return SunMedium;
    return Sun;
  }
  if (percent <= 1) return VolumeX;
  if (percent <= 100) return Volume1;
  return Volume2;
};

// VLC-style vertical bar shown while swiping: brightness on the left edge,
// volume on the right edge. The icon and the fill follow the level, and the
// volume bar spans 0-200%, with the part over 100% in a darker purple.
const GestureHud = ({
  side,
  percent,
  visible,
  onPercentChange,
  onInteract,
}: GestureHudProps) => {
  const anim = useRef(new Animated.Value(0)).current;
  const isBrightness = side === "brightness";
  const max = isBrightness ? 100 : 200;
  const clampedPercent = Math.min(Math.max(percent, 0), max);
  const fillHeight = (clampedPercent / max) * BAR_HEIGHT;
  const boostHeight =
    !isBrightness && clampedPercent > 100
      ? ((clampedPercent - 100) / max) * BAR_HEIGHT
      : 0;
  const LevelIcon = iconForLevel(side, clampedPercent);

  useEffect(() => {
    if (visible) {
      anim.setValue(0);
      Animated.spring(anim, {
        toValue: 1,
        friction: 7,
        tension: 120,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(anim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, anim]);

  const handleInteraction = (y: number) => {
    onInteract?.();
    const p = Math.max(0, Math.min(1, (BAR_HEIGHT - y) / BAR_HEIGHT));
    const value = p * max;
    onPercentChange?.(value);
    const native = value / 100;
    if (isBrightness) {
      Brightness.setBrightnessAsync(Math.min(1, native)).catch(() => {});
    } else {
      // Values over 1 ask the device for volume boost; a device that cannot
      // do it clamps silently.
      VolumeManager.setVolume(native).catch(() => {});
    }
  };

  const pan = Gesture.Pan()
    .onBegin((e) => {
      handleInteraction(e.y);
    })
    .onUpdate((e) => {
      handleInteraction(e.y);
    })
    .runOnJS(true);

  return (
    <Animated.View
      pointerEvents={visible ? "auto" : "none"}
      style={{
        position: "absolute",
        top: "50%",
        transform: [{ translateY: -BAR_HEIGHT / 2 }],
        ...(isBrightness ? { right: 24 } : { left: 24 }),
        opacity: anim,
        zIndex: 20,
      }}
    >
      <GestureDetector gesture={pan}>
        <View
          style={{ width: BAR_WIDTH, height: BAR_HEIGHT }}
          className="items-center rounded-md bg-black/60 overflow-hidden"
        >
          {/* Full fill for the 0-100 range. */}
          <View
            style={{
              width: "100%",
              height: fillHeight,
              position: "absolute",
              bottom: 0,
              backgroundColor: PRIMARY,
            }}
          />
          {/* The part from 100% to 200% on the volume bar, in a deeper purple. */}
          {boostHeight > 0 && (
            <View
              style={{
                width: "100%",
                height: boostHeight,
                position: "absolute",
                bottom: (100 / max) * BAR_HEIGHT,
                backgroundColor: BOOST_COLOR,
              }}
            />
          )}

          {/* Icon at the bottom, matching the level. */}
          <View
            style={{
              position: "absolute",
              bottom: 14,
              alignItems: "center",
            }}
          >
            <Icon
              as={LevelIcon}
              size={20}
              className="text-white"
              style={{ opacity: 0.95 }}
            />
          </View>
        </View>
      </GestureDetector>
    </Animated.View>
  );
};

export default GestureHud;

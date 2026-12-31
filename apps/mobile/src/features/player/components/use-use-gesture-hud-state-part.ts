import * as Haptics from "expo-haptics";
import { useEffect, useRef } from "react";
import { Animated, Easing } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  clamp,
  DIM_PERCENT,
  type GestureHudProps,
  type GestureHudSide,
  iconForLevel,
  KNOB_SIZE,
  TRACK_HEIGHT,
} from "@/features/player/components/gesture-hud-state-values";
import {
  setPlayerBrightnessPercent,
  setPlayerVolumePercent,
} from "@/features/player/lib/player-boost";
import { MAX_BOOST_PERCENT } from "@/features/player/lib/player-boost-values";
import { useThemeColors } from "@/lib/use-theme-colors";

export const useGestureHudStatePart = (props: GestureHudProps) => {
  const {
    side,
    percent,
    visible,
    onPercentChange,
    onInteract,
    onRequestHide,
    onAnnounce,
  } = props;
  const anim = useRef(new Animated.Value(0)).current;
  // The level saved before a mute or dim tap, so the next tap restores it.
  // The side is kept with it: a tap on the other side starts fresh.
  const savedRef = useRef<{ side: GestureHudSide; percent: number } | null>(
    null,
  );
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const isBrightness = side === "brightness";
  const max = MAX_BOOST_PERCENT;
  const clampedPercent = clamp(percent, 0, max);
  const fillHeight = (clampedPercent / max) * TRACK_HEIGHT;
  const knobBottom = clamp(
    fillHeight - KNOB_SIZE / 2,
    0,
    TRACK_HEIGHT - KNOB_SIZE,
  );
  const LevelIcon = iconForLevel(side, clampedPercent);
  const isMutedOrDim = isBrightness
    ? clampedPercent <= DIM_PERCENT
    : clampedPercent <= 1;
  const inBoost = clampedPercent > 100;

  useEffect(() => {
    if (visible) {
      anim.setValue(0);
      Animated.spring(anim, {
        toValue: 1,
        damping: 20,
        stiffness: 240,
        mass: 0.7,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(anim, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    }
  }, [visible, anim]);

  const applyLevel = (value: number) => {
    if (isBrightness) setPlayerBrightnessPercent(value);
    else setPlayerVolumePercent(value);
  };

  const handleInteraction = (y: number) => {
    onInteract?.();
    const p = clamp((TRACK_HEIGHT - y) / TRACK_HEIGHT, 0, 1);
    const value = p * max;
    onPercentChange?.(value);
    applyLevel(value);
  };

  const toggleMuteOrDim = () => {
    onInteract?.();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const saved =
      savedRef.current?.side === side ? savedRef.current.percent : null;
    if (saved != null) {
      savedRef.current = null;
      onPercentChange?.(saved);
      applyLevel(saved);
      onAnnounce?.(isBrightness ? "Undimmed." : "Unmuted.");
    } else {
      savedRef.current = {
        side,
        percent: clampedPercent > DIM_PERCENT + 1 ? clampedPercent : 100,
      };
      const low = isBrightness ? DIM_PERCENT : 0;
      onPercentChange?.(low);
      applyLevel(low);
      onAnnounce?.(isBrightness ? "Dimmed." : "Muted.");
    }
    onRequestHide?.();
  };
  return {
    anim,
    colors,
    insets,
    isBrightness,
    fillHeight,
    knobBottom,
    LevelIcon,
    isMutedOrDim,
    inBoost,
    handleInteraction,
    toggleMuteOrDim,
  };
};

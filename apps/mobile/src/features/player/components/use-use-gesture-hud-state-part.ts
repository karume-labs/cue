import * as Brightness from "expo-brightness";
import * as Haptics from "expo-haptics";
import { useEffect, useRef } from "react";
import { Animated, Easing } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { VolumeManager } from "react-native-volume-manager";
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
  markPlayerBrightnessChanged,
  markPlayerVolumeChanged,
} from "@/features/player/lib/player-system-levels";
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
  const max = isBrightness ? 100 : 200;
  const clampedPercent = clamp(percent, 0, max);
  const primaryHeight = (Math.min(clampedPercent, 100) / max) * TRACK_HEIGHT;
  const boostHeight = Math.max(0, (clampedPercent - 100) / max) * TRACK_HEIGHT;
  const fillHeight = primaryHeight + boostHeight;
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
    const native = value / 100;
    if (isBrightness) {
      const level = Math.min(1, native);
      markPlayerBrightnessChanged(level);
      Brightness.setBrightnessAsync(level).catch(() => {});
    } else {
      markPlayerVolumeChanged();
      // Values over 1 ask the device for volume boost; a device that cannot
      // do it clamps silently.
      VolumeManager.setVolume(native).catch(() => {});
    }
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
      onAnnounce?.(isBrightness ? "Brightness restored." : "Sound restored.");
    } else {
      savedRef.current = {
        side,
        percent: clampedPercent > DIM_PERCENT + 1 ? clampedPercent : 100,
      };
      const low = isBrightness ? DIM_PERCENT : 0;
      onPercentChange?.(low);
      applyLevel(low);
      onAnnounce?.(isBrightness ? "Screen dimmed." : "Sound muted.");
    }
    onRequestHide?.();
  };
  return {
    anim,
    colors,
    insets,
    isBrightness,
    primaryHeight,
    boostHeight,
    knobBottom,
    LevelIcon,
    isMutedOrDim,
    inBoost,
    handleInteraction,
    toggleMuteOrDim,
  };
};

import * as Brightness from "expo-brightness";
import { useCallback, useEffect, useRef } from "react";
import { Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SwipeSide } from "@/features/player/components/gesture-layer-helpers";
import {
  clamp,
  MAX_PERCENT,
  SWIPE_TRAVEL_FRACTION,
  SWIPE_TRAVEL_MAX,
  SWIPE_TRAVEL_MIN,
} from "@/features/player/components/gesture-layer-helpers";
import {
  setPlayerBrightnessPercent,
  setPlayerVolumePercent,
} from "@/features/player/lib/player-boost";
import SettingsPermission from "~/modules/settings-permission";

export const useGestureLayerStatePart = () => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const dragBaseRef = useRef(50);
  const dragTravelRef = useRef(0);
  const swipeTravel = clamp(
    height * SWIPE_TRAVEL_FRACTION,
    SWIPE_TRAVEL_MIN,
    SWIPE_TRAVEL_MAX,
  );
  // Swipe up = negative travel = positive change. Travel is measured from the
  // start point, so the bar follows the finger directly.
  const travelToDelta = (translationY: number) =>
    -(translationY / swipeTravel) * MAX_PERCENT;
  // "Modify system settings" is asked for in onboarding. Playback never opens
  // that system screen: a brightness swipe without it only says where to allow
  // it, so nothing interrupts the film.
  const brightnessGrantedRef = useRef(Platform.OS !== "android");
  // The side the current drag is driving, or null when this drag does nothing.
  const activeSideRef = useRef<SwipeSide | null>(null);
  // Set while a two-finger pinch is recognized.
  const pinchActiveRef = useRef(false);
  // Set only when this contact really entered a long press.
  const longPressActiveRef = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        if (Platform.OS === "android") {
          brightnessGrantedRef.current =
            SettingsPermission.isWriteSettingsGranted();
        } else {
          // Playback never asks for a permission: it only checks the grant.
          const permission = await Brightness.getPermissionsAsync();
          brightnessGrantedRef.current = permission.granted;
        }
      } catch (e) {
        console.warn("Failed to check brightness permission", e);
      }
    })();
  }, []);

  const applyNative = useCallback((side: SwipeSide, percent: number) => {
    if (side === "brightness") setPlayerBrightnessPercent(percent);
    else setPlayerVolumePercent(percent);
  }, []);

  return {
    width,
    insets,
    dragBaseRef,
    dragTravelRef,
    travelToDelta,
    brightnessGrantedRef,
    activeSideRef,
    pinchActiveRef,
    longPressActiveRef,
    applyNative,
  };
};

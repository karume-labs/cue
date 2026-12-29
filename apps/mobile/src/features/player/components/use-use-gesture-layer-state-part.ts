import * as Brightness from "expo-brightness";
import { useCallback, useEffect, useRef } from "react";
import { Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { VolumeManager } from "react-native-volume-manager";
import type { SwipeSide } from "@/features/player/components/gesture-layer-helpers";
import {
  clamp,
  MAX_PERCENT,
  SWIPE_TRAVEL_FRACTION,
  SWIPE_TRAVEL_MAX,
  SWIPE_TRAVEL_MIN,
} from "@/features/player/components/gesture-layer-helpers";
import {
  markPlayerBrightnessChanged,
  markPlayerVolumeChanged,
} from "@/features/player/lib/player-system-levels";
import SettingsPermission from "~/modules/settings-permission";

export const useGestureLayerStatePart = () => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // The level each swipe starts from. Refs, not state: a pan can start and
  // move inside the same frame, and it must read the fresh value at once.
  const startBrightnessRef = useRef(50);
  const startVolumeRef = useRef(50);
  // Level where the current drag began, the newest finger travel, and a token
  // so a late async level read touches only the drag it belongs to.
  const dragBaseRef = useRef(50);
  const dragTravelRef = useRef(0);
  const dragTokenRef = useRef(0);
  const dragMovedRef = useRef(false);
  const swipeTravel = clamp(
    height * SWIPE_TRAVEL_FRACTION,
    SWIPE_TRAVEL_MIN,
    SWIPE_TRAVEL_MAX,
  );
  // Swipe up = negative travel = positive change. Travel is measured from the
  // start point, so the bar follows the finger directly.
  const travelToDelta = (translationY: number) =>
    -(translationY / swipeTravel) * MAX_PERCENT;
  const swipeSideRef = useRef<SwipeSide>("brightness");
  // "Modify system settings" is asked for in onboarding. Playback never opens
  // that system screen: a brightness swipe without it only says where to allow
  // it, so nothing interrupts the film.
  const brightnessGrantedRef = useRef(Platform.OS !== "android");
  // The side the current drag is driving, or null when this drag does nothing.
  const activeSideRef = useRef<SwipeSide | null>(null);
  // Set while a two-finger pinch is recognized. A phone held sideways often
  // rests a second thumb on the screen, so "more than one finger down" is not
  // a pinch; only an actual zoom is, and the swipe and hold gestures give way
  // to it then instead of counting fingers.
  const pinchActiveRef = useRef(false);
  // Set only when this contact really entered a long press, so lifts from
  // normal taps and pinches never call the hold-to-seek end handler.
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
        const b = await Brightness.getBrightnessAsync();
        startBrightnessRef.current = b * 100;
        const v = await VolumeManager.getVolume();
        if (typeof v === "number") startVolumeRef.current = v * 100;
        else if (v && typeof v.volume === "number")
          startVolumeRef.current = v.volume * 100;
      } catch (e) {
        console.warn("Failed to initialize volume/brightness", e);
      }
    })();
  }, []);

  const applyNative = useCallback((side: SwipeSide, percent: number) => {
    if (side === "brightness") {
      const level = Math.min(1, Math.max(0, percent) / 100);
      // Keep the start level in step with the OS, so the next swipe starts
      // where this one stopped.
      startBrightnessRef.current = Math.min(100, percent);
      markPlayerBrightnessChanged(level);
      // Brightness has 100% as its ceiling.
      Brightness.setBrightnessAsync(level).catch(() => {});
    } else {
      startVolumeRef.current = percent;
      markPlayerVolumeChanged();
      // Volume spans 0-200%: 100% is half the bar and the top half boosts.
      VolumeManager.setVolume(Math.max(0, Math.min(2, percent / 100))).catch(
        () => {},
      );
    }
  }, []);
  return {
    width,
    insets,
    startBrightnessRef,
    startVolumeRef,
    dragBaseRef,
    dragTravelRef,
    dragTokenRef,
    dragMovedRef,
    travelToDelta,
    swipeSideRef,
    brightnessGrantedRef,
    activeSideRef,
    pinchActiveRef,
    longPressActiveRef,
    applyNative,
  };
};

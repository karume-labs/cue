import * as Brightness from "expo-brightness";
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, Pressable, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { VolumeManager } from "react-native-volume-manager";
import SettingsPermission from "~/modules/settings-permission";

// Two taps inside this window at the same spot are treated as a double-tap, so
// the second tap must not toggle the controls on top of the first one.
const DOUBLE_TAP_WINDOW_MS = 250;

// Swipes map to a VLC-style 0-200% range. The native brightness/volume APIs
// only accept 0-1, so anything above 100% shows on the HUD but is clamped when
// written to the OS.
const MAX_PERCENT = 200;

type SwipeSide = "brightness" | "volume";

interface GestureLayerProps {
  /** Single tap on free space: show or hide the controls. */
  onSingleTap: () => void;
  /** Double tap in the middle third of the screen (play/pause). */
  onCenterTap: () => void;
  onDoubleTapLeft: () => void;
  onDoubleTapRight: () => void;
  onControlsInteract: () => void;
  onLongPressStart: (direction: "forward" | "backward") => void;
  onLongPressEnd: () => void;
  onSwipeStart: (side: SwipeSide) => void;
  onSwipeUpdate: (percent: number) => void;
  onSwipeEnd: () => void;
  /** Called instead of opening a system screen when brightness is not allowed. */
  onBrightnessBlocked?: () => void;
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const GestureLayer: React.FC<GestureLayerProps> = ({
  onSingleTap,
  onCenterTap,
  onDoubleTapLeft,
  onDoubleTapRight,
  onControlsInteract,
  onLongPressStart,
  onLongPressEnd,
  onSwipeStart,
  onSwipeUpdate,
  onSwipeEnd,
  onBrightnessBlocked,
}) => {
  const { width, height } = useWindowDimensions();
  const [startBrightnessPercent, setStartBrightnessPercent] = useState(50);
  const [startVolumePercent, setStartVolumePercent] = useState(50);
  const swipeSideRef = useRef<SwipeSide>("brightness");
  // "Modify system settings" is asked for in onboarding. Playback never opens
  // that system screen: a brightness swipe without it only says where to allow
  // it, so nothing interrupts the film.
  const brightnessGrantedRef = useRef(Platform.OS !== "android");
  // The side the current drag is driving, or null when this drag does nothing.
  const activeSideRef = useRef<SwipeSide | null>(null);

  useEffect(() => {
    (async () => {
      try {
        if (Platform.OS === "android") {
          brightnessGrantedRef.current =
            SettingsPermission.isWriteSettingsGranted();
        } else {
          await Brightness.requestPermissionsAsync();
        }
        const b = await Brightness.getBrightnessAsync();
        setStartBrightnessPercent(b * 100);
        const v = await VolumeManager.getVolume();
        if (typeof v === "number") setStartVolumePercent(v * 100);
        else if (v && typeof v.volume === "number")
          setStartVolumePercent(v.volume * 100);
      } catch (e) {
        console.warn("Failed to initialize volume/brightness", e);
      }
    })();
  }, []);

  const applyNative = useCallback((side: SwipeSide, percent: number) => {
    const native = Math.min(1, percent / 100);
    if (side === "brightness") {
      Brightness.setBrightnessAsync(native).catch(() => {});
    } else {
      VolumeManager.setVolume(native).catch(() => {});
    }
  }, []);

  const pan = Gesture.Pan()
    // A small movement must stay a tap, not a brightness/volume jump.
    .minDistance(12)
    .onStart((e) => {
      onControlsInteract();
      const side = e.x < width / 2 ? "brightness" : "volume";
      if (side === "brightness" && !brightnessGrantedRef.current) {
        // No system screen during playback: say where the switch is and let the
        // film carry on untouched.
        activeSideRef.current = null;
        onBrightnessBlocked?.();
        return;
      }
      activeSideRef.current = side;
      swipeSideRef.current = side;
      onSwipeStart(side);
      // Fetch fresh on start to avoid jumping if changed elsewhere
      if (side === "brightness") {
        Brightness.getBrightnessAsync()
          .then((val) => setStartBrightnessPercent(val * 100))
          .catch(() => {});
      } else {
        VolumeManager.getVolume()
          .then((val) => {
            const v =
              typeof val === "number"
                ? val
                : val && typeof val.volume === "number"
                  ? val.volume
                  : 0;
            setStartVolumePercent(v * 100);
          })
          .catch(() => {});
      }
    })
    .onUpdate((e) => {
      const side = activeSideRef.current;
      if (!side) return;
      onControlsInteract();
      // Delta as percentage of screen height (swipe up = positive delta),
      // scaled so a full-screen swipe reaches the 200% ceiling.
      const start =
        side === "brightness" ? startBrightnessPercent : startVolumePercent;
      const delta = -(e.translationY / height) * MAX_PERCENT;
      const percent = clamp(start + delta, 0, MAX_PERCENT);
      applyNative(side, percent);
      onSwipeUpdate(percent);
    })
    .onFinalize(() => {
      if (!activeSideRef.current) return;
      activeSideRef.current = null;
      onSwipeEnd();
    })
    .runOnJS(true);

  // Taps use a Pressable: it fires only for real taps (no drag), and one code
  // path means nothing toggles twice. A tap waits 250 ms so a double tap in
  // the outer thirds can seek instead.
  const lastTapAt = useRef(0);
  const pendingTap = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handlePress = (pageX: number) => {
    const now = Date.now();
    const inMiddle = pageX > width / 3 && pageX < (width * 2) / 3;

    if (now - lastTapAt.current < DOUBLE_TAP_WINDOW_MS) {
      lastTapAt.current = 0;
      if (pendingTap.current) {
        clearTimeout(pendingTap.current);
        pendingTap.current = null;
      }
      onControlsInteract();
      if (inMiddle) {
        // Double tap in the middle plays or pauses. A single tap never does.
        console.info("[gesture] double tap center play/pause");
        onCenterTap();
        return;
      }
      console.info(
        `[gesture] double tap ${pageX < width / 2 ? "left" : "right"}`,
      );
      if (pageX < width / 2) onDoubleTapLeft();
      else onDoubleTapRight();
      return;
    }

    lastTapAt.current = now;
    pendingTap.current = setTimeout(() => {
      pendingTap.current = null;
      // A single tap anywhere on free space only shows or hides the controls.
      console.info("[gesture] single tap toggle controls");
      onSingleTap();
    }, DOUBLE_TAP_WINDOW_MS);
  };

  const longPress = Gesture.LongPress()
    .minDuration(350)
    .maxDistance(Number.MAX_SAFE_INTEGER)
    .onStart((e) => {
      onLongPressStart(e.x < width / 2 ? "backward" : "forward");
    })
    .onEnd(() => {
      onLongPressEnd();
    })
    .onFinalize(() => {
      onLongPressEnd();
    })
    .runOnJS(true);

  // pan and longPress race each other: whichever activates first wins, so a
  // swipe (movement) never also triggers hold-to-seek, and a hold (time) never
  // also triggers a swipe. They stay simultaneous with the taps so the single
  // tap still fires immediately instead of waiting ~300ms for the double tap to
  // fail; the timestamp guard above keeps a double-tap's second tap from also
  // toggling the controls.
  const composed = Gesture.Simultaneous(Gesture.Race(pan, longPress));

  return (
    <GestureDetector gesture={composed}>
      <Pressable
        className="absolute inset-0 z-0 bg-transparent"
        onPress={(event) => handlePress(event.nativeEvent.pageX)}
      />
    </GestureDetector>
  );
};

export default GestureLayer;

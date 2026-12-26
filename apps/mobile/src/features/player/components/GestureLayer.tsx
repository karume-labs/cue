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

// A pinch that only jitters must not flip the picture, so the fingers have to
// spread or squeeze by this much before the mode changes.
const PINCH_FILL_SCALE = 1.1;
const PINCH_FIT_SCALE = 0.9;
// The fingers of a pinch lift as taps. They belong to the pinch, so a tap that
// lands this soon after one does not toggle the controls.
const PINCH_TAP_GUARD_MS = 400;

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
  /** Spread or squeeze: the picture should fill the screen or fit inside it. */
  onPinch: (mode: "fit" | "fill") => void;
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
  onPinch,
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
    if (side === "brightness") {
      // Brightness has 100% as its ceiling.
      Brightness.setBrightnessAsync(Math.min(1, percent / 100)).catch(() => {});
    } else {
      // Volume spans 0-200%: 100% is half the bar and the top half boosts.
      VolumeManager.setVolume(Math.max(0, Math.min(2, percent / 100))).catch(
        () => {},
      );
    }
  }, []);

  const pan = Gesture.Pan()
    // A small movement must stay a tap, not a brightness/volume jump.
    .minDistance(12)
    .onStart((e) => {
      // The pinch owns this contact: brightness and volume must not move with
      // it, and no level bar should appear over the zoom.
      if (pinchActiveRef.current) {
        activeSideRef.current = null;
        return;
      }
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
      // The pinch started while this swipe was running: let go of the setting
      // instead of dragging it along with the zoom.
      if (pinchActiveRef.current) {
        activeSideRef.current = null;
        onSwipeEnd();
        return;
      }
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
  // Set while a pinch runs, so the fingers lifting off it are not read as a
  // tap on free space.
  const pinchAt = useRef(0);

  const handlePress = (pageX: number) => {
    if (Date.now() - pinchAt.current < PINCH_TAP_GUARD_MS) return;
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
        onCenterTap();
        return;
      }
      if (pageX < width / 2) onDoubleTapLeft();
      else onDoubleTapRight();
      return;
    }

    lastTapAt.current = now;
    pendingTap.current = setTimeout(() => {
      pendingTap.current = null;
      // The pinch may have started while this tap was waiting out the double
      // tap window; a tap that resolves during one does nothing.
      if (Date.now() - pinchAt.current < PINCH_TAP_GUARD_MS) return;
      // A single tap anywhere on free space only shows or hides the controls.
      onSingleTap();
    }, DOUBLE_TAP_WINDOW_MS);
  };

  const longPress = Gesture.LongPress()
    .minDuration(350)
    .maxDistance(Number.MAX_SAFE_INTEGER)
    .onStart((e) => {
      // A resting second finger must not refuse a one-finger rewind, but a
      // pinch that has already begun must not seek while it zooms.
      if (pinchActiveRef.current) return;
      longPressActiveRef.current = true;
      onLongPressStart(e.x < width / 2 ? "backward" : "forward");
    })
    .onEnd(() => {
      if (!longPressActiveRef.current) return;
      longPressActiveRef.current = false;
      onLongPressEnd();
    })
    .onFinalize(() => {
      if (!longPressActiveRef.current) return;
      longPressActiveRef.current = false;
      onLongPressEnd();
    })
    .runOnJS(true);

  // Spread the fingers and the picture fills the screen, squeeze them and it
  // fits inside it again - the same setting as the Fit/Fill button, so the two
  // never disagree. The direction decides; a pinch that ends where it started
  // changes nothing.
  const pinch = Gesture.Pinch()
    .onStart(() => {
      pinchActiveRef.current = true;
      pinchAt.current = Date.now();
      // A hold-to-seek that is already running stops here: the second finger
      // joined to zoom, not to keep skipping through the video.
      onLongPressEnd();
      onControlsInteract();
    })
    .onUpdate(() => {
      // Keep the tap guard fresh for as long as the fingers are moving.
      pinchAt.current = Date.now();
    })
    .onEnd((e) => {
      pinchAt.current = Date.now();
      if (e.scale >= PINCH_FILL_SCALE) onPinch("fill");
      else if (e.scale <= PINCH_FIT_SCALE) onPinch("fit");
    })
    .onFinalize(() => {
      // Only a pinch that really ran owns the taps that follow it. A handler
      // that gave up before it began must not swallow a normal tap, so the
      // guard is set only when this pinch had claimed the contact.
      if (pinchActiveRef.current) pinchAt.current = Date.now();
      pinchActiveRef.current = false;
    })
    .runOnJS(true);

  // pan and longPress race each other: whichever activates first wins, so a
  // swipe (movement) never also triggers hold-to-seek, and a hold (time) never
  // also triggers a swipe. They stay simultaneous with the taps so the single
  // tap still fires immediately instead of waiting ~300ms for the double tap to
  // fail; the timestamp guard above keeps a double-tap's second tap from also
  // toggling the controls. The pinch runs alongside both instead of racing
  // them: a swipe can be well underway when the second finger lands, and a
  // race would hand the contact to whichever noticed first. It claims the
  // contact through `pinchActiveRef`, which the other two give way to.
  const composed = Gesture.Simultaneous(Gesture.Race(pan, longPress), pinch);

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

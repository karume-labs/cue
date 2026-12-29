import { usePathname } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Animated } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { TipId } from "@/features/onboarding/tips";
import { useAnyOverlayOpen } from "@/lib/overlay-gate";
import { useResponsive } from "@/lib/responsive";
import { useOnboardingStore } from "@/stores/onboarding-store";

export interface ScreenTipProps {
  tipId: TipId;
  /** Space from the bottom of the screen, in dp. Defaults to above the tab bar. */
  bottom?: number;
  /** False keeps the tip away while the screen is busy (e.g. the end card). */
  active?: boolean;
  /** Tells the screen when the note is on the screen, so it can hold still. */
  onVisibilityChange?: (visible: boolean) => void;
  /** The route this note belongs to. The note leaves with its screen. */
  path?: string;
  /**
   * Draw the note inside its screen instead of the root portal. The player's
   * gesture layer sits above the portal, so a note there must be a sibling of
   * it or the buttons never receive a tap.
   */
  inline?: boolean;
}

export const useScreenTipState = ({
  tipId,
  bottom,
  active = true,
  onVisibilityChange,
  path,
  inline = false,
}: ScreenTipProps) => {
  const insets = useSafeAreaInsets();
  const { sideRail } = useResponsive();
  const hasSeenOnboarding = useOnboardingStore(
    (store) => store.hasSeenOnboarding,
  );
  const seen = useOnboardingStore((store) => store.seenTips.includes(tipId));
  const tipsEnabled = useOnboardingStore((store) => store.tipsEnabled);
  const markTipSeen = useOnboardingStore((store) => store.markTipSeen);
  const markAllTipsSeen = useOnboardingStore((store) => store.markAllTipsSeen);
  const [shown, setShown] = useState(false);
  const anim = useRef(new Animated.Value(0)).current;
  // A dialog has the screen: the note waits instead of stacking on top of it.
  const blocked = useAnyOverlayOpen();
  const pathname = usePathname();
  // The note lives in the root portal, so it also watches the route: a tab
  // that keeps its state must not float a note over another screen.
  const onRoute = path == null || pathname.startsWith(path);
  // Once the note is up it stays up until the user closes it or leaves the
  // screen, even though it counts as seen from the moment it appears.
  const visible = tipsEnabled && shown && active && !blocked && onRoute;

  const notifyRef = useRef(onVisibilityChange);
  notifyRef.current = onVisibilityChange;
  useEffect(() => {
    notifyRef.current?.(visible);
  }, [visible]);

  useEffect(() => {
    if (!hasSeenOnboarding || !tipsEnabled || seen || !active || blocked)
      return;
    // Wait for the screen to settle. A card on the first frame covers the very
    // content it points at.
    const timer = setTimeout(() => {
      setShown(true);
      // Seen as soon as it is on screen: leaving the screen without a tap must
      // not bring the same note back on the next visit.
      markTipSeen(tipId);
      Animated.timing(anim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }, 700);
    return () => clearTimeout(timer);
  }, [
    active,
    anim,
    blocked,
    hasSeenOnboarding,
    seen,
    tipsEnabled,
    markTipSeen,
    tipId,
  ]);

  // Leaving the screen takes the note away for good. It is already counted as
  // seen, so a return to the tab must not put it back.
  useEffect(() => {
    if (onRoute) return;
    setShown(false);
    anim.setValue(0);
  }, [onRoute, anim]);

  // The root portal keeps the note above the tab bar. Inside the screen the bar
  // is drawn later and covered the buttons.
  return {
    anim,
    bottom,
    inline,
    insets,
    markAllTipsSeen,
    setShown,
    sideRail,
    tipId,
    visible,
  };
};

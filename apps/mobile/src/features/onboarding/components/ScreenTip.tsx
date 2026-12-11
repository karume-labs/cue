import { Portal } from "@rn-primitives/portal";
import { usePathname } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Animated, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { TAB_BAR_HEIGHT, TAB_BAR_MARGIN } from "@/lib/constants";
import { useAnyOverlayOpen } from "@/lib/overlayGate";
import { useOnboardingStore } from "@/stores/onboardingStore";
import { TIPS, type TipId } from "../tips";

interface ScreenTipProps {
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

// A short note on the screen it talks about. It shows the first time the user
// reaches this place and never again, so the guidance is where the work is.
// The note sits over the content and never blocks the whole screen.
const ScreenTip: React.FC<ScreenTipProps> = ({
  tipId,
  bottom,
  active = true,
  onVisibilityChange,
  path,
  inline = false,
}) => {
  const insets = useSafeAreaInsets();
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

  if (!visible) return null;

  const { icon, title, body } = TIPS[tipId];
  const offset = bottom ?? TAB_BAR_HEIGHT + TAB_BAR_MARGIN + insets.bottom + 12;

  const dismiss = () => {
    Animated.timing(anim, {
      toValue: 0,
      duration: 160,
      useNativeDriver: true,
    }).start(() => setShown(false));
  };

  const card = (
    <Animated.View
      pointerEvents="box-none"
      accessibilityLiveRegion="polite"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: offset,
        opacity: anim,
        transform: [
          {
            translateY: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [12, 0],
            }),
          },
        ],
      }}
      className="px-4 items-center"
    >
      <View className="w-full max-w-[560px] bg-card border border-border rounded-xl p-4">
        <View className="flex-row items-center gap-3">
          <View className="size-10 rounded-full bg-primary/15 items-center justify-center">
            <Icon as={icon} size={20} className="text-primary" />
          </View>
          <Text className="flex-1 text-foreground font-bold text-[17px] leading-[24px]">
            {title}
          </Text>
        </View>

        <Text className="text-muted-foreground text-[15px] leading-[22px] mt-2">
          {body}
        </Text>

        <View className="flex-row items-center justify-between mt-4">
          <TouchableOpacity
            onPress={markAllTipsSeen}
            accessibilityRole="button"
            accessibilityLabel="Turn off these tips"
            className="px-2 py-2"
          >
            <Text className="text-muted-foreground text-[15px] leading-[22px] font-semibold">
              Turn off tips
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={dismiss}
            accessibilityRole="button"
            accessibilityLabel="Close this tip"
            className="px-5 py-2.5 rounded-md bg-primary"
          >
            <Text className="text-primary-foreground text-[15px] leading-[22px] font-bold">
              Got it
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );

  if (inline) return card;

  // The root portal keeps the note above the tab bar. Inside the screen the bar
  // is drawn later and covered the buttons.
  return <Portal name={`screen-tip-${tipId}`}>{card}</Portal>;
};

export default ScreenTip;

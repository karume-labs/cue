import { usePathname } from "expo-router";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  Easing,
  Modal,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import { Text } from "@/components/ui/text";
import { TAB_BAR_HEIGHT, TAB_BAR_MARGIN } from "@/lib/constants";
import { useOverlayRegistration } from "@/lib/overlayGate";
import { useThemeColors } from "@/lib/useThemeColors";
import type { HelpContent } from "./types";

/** How long a long-press label stays on screen. */
export const HELP_TIP_MS = 5000;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const RING_SIZE = 20;
const RING_RADIUS = 7;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

interface HelpTip {
  content: HelpContent;
  /** Changes on every long press, so a repeat press restarts the entry. */
  key: number;
}

interface HelpContextValue {
  /** Shows the timed label. A new call replaces the current label. */
  showHelp: (content: HelpContent) => void;
  /** Opens the help dialog right away (screen reader custom action). */
  openHelp: (content: HelpContent) => void;
  /** True while the label or its dialog is open. */
  helpOpen: boolean;
}

const HelpContext = createContext<HelpContextValue | null>(null);

/** True while a help label or the help dialog is open. */
export const useHelpOpen = (): boolean => {
  const value = useContext(HelpContext);
  return value?.helpOpen ?? false;
};

export const useHelp = (): HelpContextValue => {
  const value = useContext(HelpContext);
  if (!value) {
    // A screen outside the provider still works; it just has no overlay.
    return {
      showHelp: () => {},
      openHelp: () => {},
      helpOpen: false,
    };
  }
  return value;
};

export const HelpProvider = ({ children }: { children: ReactNode }) => {
  const [tip, setTip] = useState<HelpTip | null>(null);
  const [dialog, setDialog] = useState<HelpContent | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progress = useRef(new Animated.Value(1)).current;
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { height } = useWindowDimensions();

  const clearTimer = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const clearTip = useCallback(() => {
    clearTimer();
    progress.stopAnimation();
    setTip(null);
  }, [clearTimer, progress]);

  const showHelp = useCallback(
    (content: HelpContent) => {
      clearTimer();
      progress.stopAnimation();
      progress.setValue(1);
      setTip({ content, key: Date.now() });
      Animated.timing(progress, {
        toValue: 0,
        duration: HELP_TIP_MS,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start();
      timer.current = setTimeout(() => {
        timer.current = null;
        setTip(null);
      }, HELP_TIP_MS);
    },
    [clearTimer, progress],
  );

  const openHelp = useCallback(
    (content: HelpContent) => {
      clearTip();
      setDialog(content);
    },
    [clearTip],
  );

  const openTipDialog = useCallback(() => {
    if (!tip) return;
    openHelp(tip.content);
  }, [openHelp, tip]);

  const closeDialog = useCallback(() => setDialog(null), []);

  // The label is a temporary note for the screen that showed it. Leaving that
  // screen takes it away; a dialog stays until it is closed.
  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname is the trigger for clearing the label.
  useEffect(() => {
    clearTip();
  }, [pathname, clearTip]);

  useEffect(() => {
    return () => {
      clearTimer();
      progress.stopAnimation();
    };
  }, [clearTimer, progress]);

  // The help layer counts as an overlay, so onboarding tips stay out of its way.
  useOverlayRegistration(tip !== null || dialog !== null);

  const helpOpen = tip !== null || dialog !== null;
  const value = useMemo(
    () => ({ showHelp, openHelp, helpOpen }),
    [showHelp, openHelp, helpOpen],
  );

  // Ride above the tab bar on tab screens and above the player's bottom bar in
  // the player. Every offset includes the safe area, so the label never sits
  // under the system bars.
  const inPlayer = pathname.startsWith("/player");
  const isTabScreen =
    pathname.startsWith("/discover") ||
    pathname.startsWith("/library") ||
    pathname.startsWith("/clips") ||
    pathname.startsWith("/settings");
  const tipBottom = inPlayer
    ? insets.bottom + 148
    : isTabScreen
      ? TAB_BAR_HEIGHT + TAB_BAR_MARGIN + insets.bottom + 12
      : insets.bottom + 24;

  const dialogScrollMax = Math.max(
    120,
    Math.min(420, height - insets.top - insets.bottom - 160),
  );

  return (
    <HelpContext.Provider value={value}>
      {children}

      {tip && !dialog ? (
        <View
          pointerEvents="box-none"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: tipBottom,
            alignItems: "center",
            paddingHorizontal: 20,
            zIndex: 9999,
            elevation: 40,
          }}
        >
          <TouchableOpacity
            key={tip.key}
            onPress={openTipDialog}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={`${tip.content.label}. Open help`}
            accessibilityHint="Opens a description of what this button does"
            accessibilityLiveRegion="polite"
            focusable
            delayLongPress={HELP_TIP_MS}
            className="max-w-[560px] flex-row items-center gap-2.5 rounded-md border border-primary/40 bg-card px-4 py-2"
          >
            <Text className="flex-shrink text-foreground text-[14px] leading-[20px] font-semibold">
              {tip.content.label}
            </Text>
            <Svg width={RING_SIZE} height={RING_SIZE} viewBox="0 0 20 20">
              <Circle
                cx="10"
                cy="10"
                r={RING_RADIUS}
                stroke={colors.border}
                strokeWidth={2}
                fill="none"
                opacity={0.45}
              />
              <AnimatedCircle
                cx="10"
                cy="10"
                r={RING_RADIUS}
                stroke={colors.primary}
                strokeWidth={2}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
                strokeDashoffset={progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [RING_CIRCUMFERENCE, 0],
                })}
                transform="rotate(-90 10 10)"
              />
            </Svg>
          </TouchableOpacity>
        </View>
      ) : null}

      <Modal
        visible={dialog !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeDialog}
      >
        <View
          className="flex-1 items-center justify-center bg-black/60 px-5"
          style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
        >
          <View
            accessibilityViewIsModal
            className="w-full max-w-[520px] overflow-hidden rounded-md border border-border bg-card"
            style={{
              maxHeight: Math.max(
                200,
                height - insets.top - insets.bottom - 32,
              ),
            }}
          >
            <View className="flex-row items-center gap-3 border-b border-border/60 px-5 py-4">
              <Text
                accessibilityLiveRegion="polite"
                className="flex-1 text-foreground font-bold text-[18px] leading-[24px]"
              >
                {dialog?.label ?? ""}
              </Text>
              <TouchableOpacity
                onPress={closeDialog}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Close help"
                focusable
                className="min-h-10 items-center justify-center rounded-md border border-border/60 bg-muted px-3"
              >
                <Text className="text-foreground font-semibold text-[14px] leading-[20px]">
                  Close
                </Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              style={{ maxHeight: dialogScrollMax }}
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingVertical: 16,
              }}
              showsVerticalScrollIndicator
            >
              <Text className="text-muted-foreground text-[15px] leading-[22px]">
                {dialog?.description ?? ""}
              </Text>
              <Text className="mt-4 text-muted-foreground/70 text-[13px] leading-[18px]">
                Long press any icon button to see its label. Tap the label to
                open this help.
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </HelpContext.Provider>
  );
};

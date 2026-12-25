import { useNetworkState } from "expo-network";
import { useSegments } from "expo-router";
import { WifiOff, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";

// A phone reports "no internet" for a moment while a network hands over, and a
// notice that blinks is worse than none. The banner waits for the state to
// settle before it appears, and the connection coming back clears it on its
// own - a dismissal only lasts until the next dropout.
const CONFIRM_OFFLINE_MS = 1_500;

// The picture owns the whole screen in the player, and the player already
// reports its own source problems, so the notice sits that one out.
const HIDDEN_SEGMENTS = new Set(["player"]);

const useOfflineNotice = () => {
  const network = useNetworkState();
  const offline =
    network.isConnected === false || network.isInternetReachable === false;
  const [settled, setSettled] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!offline) {
      // Back online: the notice clears and the next dropout is announced again.
      setSettled(false);
      setDismissed(false);
      return;
    }
    const timer = setTimeout(() => setSettled(true), CONFIRM_OFFLINE_MS);
    return () => clearTimeout(timer);
  }, [offline]);

  return {
    visible: offline && settled && !dismissed,
    dismiss: () => setDismissed(true),
  };
};

interface OfflineBannerProps {
  /** Reports the height the bar takes, so screens do not add the top inset twice. */
  onHeightChange?: (height: number) => void;
}

// The whole-app "you are offline" bar. It sits above the screens rather than
// over them, so nothing is covered while it is up.
const OfflineBanner = ({ onHeightChange }: OfflineBannerProps) => {
  const insets = useSafeAreaInsets();
  const segments = useSegments() as string[];
  const { visible, dismiss } = useOfflineNotice();
  const shown = visible && !HIDDEN_SEGMENTS.has(segments[0] ?? "");

  useEffect(() => {
    if (!shown) onHeightChange?.(0);
  }, [shown, onHeightChange]);

  if (!shown) return null;

  return (
    <View
      accessibilityRole="alert"
      onLayout={(event) => onHeightChange?.(event.nativeEvent.layout.height)}
      style={{ paddingTop: insets.top + 8 }}
      className="flex-row items-center gap-3 border-b border-border/60 bg-muted px-4 pb-2.5"
    >
      <Icon as={WifiOff} size={16} className="text-muted-foreground" />
      <View className="flex-1">
        <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
          You're offline
        </Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">
          Downloads and cached pages still work.
        </Text>
      </View>
      <HelpTouchable
        help={HELP.offlineDismiss}
        onPress={dismiss}
        activeOpacity={0.7}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Dismiss the offline notice"
        className="size-7 items-center justify-center rounded-md"
      >
        <Icon as={X} size={16} className="text-muted-foreground" />
      </HelpTouchable>
    </View>
  );
};

export default OfflineBanner;

import { useNetworkState } from "expo-network";
import { useSegments } from "expo-router";
import { Wifi, WifiOff, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";

// A phone reports "no internet" for a moment while a network hands over, and a
// notice that blinks is worse than none. The alert waits for the state to
// settle before it appears.
const CONFIRM_OFFLINE_MS = 1_500;
// Once the connection is back, the "Back online" notice closes by itself.
const CONFIRM_ONLINE_MS = 3_000;

// The picture owns the whole screen in the player, and the player already
// reports its own source problems, so the notice sits that one out.
const HIDDEN_SEGMENTS = new Set(["player"]);

// The whole-app "you are offline" alert. It sits with the toasts at the
// bottom of the screen and stays until the reader taps its close button. If
// the connection returns first it changes to "Back online", then closes by
// itself after a short time.
export const OfflineBanner = () => {
  const network = useNetworkState();
  const segments = useSegments() as string[];
  const offline =
    network.isConnected === false || network.isInternetReachable === false;
  const [up, setUp] = useState(false);

  useEffect(() => {
    if (!offline) return;
    const timer = setTimeout(() => setUp(true), CONFIRM_OFFLINE_MS);
    return () => clearTimeout(timer);
  }, [offline]);

  useEffect(() => {
    if (!up || offline) return;
    const timer = setTimeout(() => setUp(false), CONFIRM_ONLINE_MS);
    return () => clearTimeout(timer);
  }, [up, offline]);

  if (!up || HIDDEN_SEGMENTS.has(segments[0] ?? "")) return null;

  return (
    <View
      accessibilityRole="alert"
      style={{ width: "100%", maxWidth: 340 }}
      className="flex-row items-center gap-3 rounded-md border border-border/60 bg-popover px-4 py-3 shadow-lg"
    >
      <Icon
        as={offline ? WifiOff : Wifi}
        size={18}
        className="text-muted-foreground"
      />
      <View className="flex-1">
        <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
          {offline ? "You're offline" : "Back online"}
        </Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">
          {offline
            ? "Downloads and cached pages still work."
            : "The connection is back."}
        </Text>
      </View>
      <HelpTouchable
        help={HELP.offlineDismiss}
        onPress={() => setUp(false)}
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

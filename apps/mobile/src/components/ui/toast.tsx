import { AlertCircle, CheckCircle2, Info } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { Animated, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useToastStore } from "@/features/shared/store/toastStore";

// The single toast layer. It sits above every screen near the bottom edge,
// fades in, and fades out by itself. It never takes touches.
const ToastHost = () => {
  const insets = useSafeAreaInsets();
  const message = useToastStore((state) => state.message);
  const kind = useToastStore((state) => state.kind);
  const id = useToastStore((state) => state.id);
  const anim = useRef(new Animated.Value(0)).current;
  const lastId = useRef(0);

  useEffect(() => {
    if (!message || id === lastId.current) return;
    lastId.current = id;
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 160,
      useNativeDriver: true,
    }).start();
  }, [message, id, anim]);

  if (!message) return null;

  const icon =
    kind === "success"
      ? CheckCircle2
      : kind === "error"
        ? AlertCircle
        : Info;
  const iconClass =
    kind === "success"
      ? "text-primary"
      : kind === "error"
        ? "text-destructive"
        : "text-foreground";

  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: insets.bottom + 78,
        alignItems: "center",
        zIndex: 1000,
        elevation: 1000,
      }}
      accessibilityLiveRegion="polite"
    >
      <Animated.View
        style={{
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [10, 0],
              }),
            },
          ],
          maxWidth: 340,
        }}
      >
        <View className="flex-row items-center gap-2 rounded-md border border-border bg-popover px-4 py-2.5 shadow-lg">
          <Icon as={icon} size={16} className={iconClass} />
          <Text className="flex-shrink text-foreground text-[13px] leading-[18px] font-semibold">
            {message}
          </Text>
        </View>
      </Animated.View>
    </View>
  );
};

export default ToastHost;

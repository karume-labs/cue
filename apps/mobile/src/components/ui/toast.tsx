import { AlertCircle, CheckCircle2, Info, X } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { Animated, Easing, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import OutlineProgress from "@/components/ui/outline-progress";
import { Text } from "@/components/ui/text";
import { useToastStore } from "@/features/shared/store/toastStore";
import { useThemeColors } from "@/lib/useThemeColors";

const TOAST_RADIUS = 14;

// The single toast layer. It sits above every screen near the bottom edge,
// fades in, and fades out by itself. Its outline empties as the time runs out,
// and the X hides it at once. Everything except the X lets touches through.
const ToastHost = () => {
  const insets = useSafeAreaInsets();
  const message = useToastStore((state) => state.message);
  const kind = useToastStore((state) => state.kind);
  const id = useToastStore((state) => state.id);
  const durationMs = useToastStore((state) => state.durationMs);
  const hide = useToastStore((state) => state.hide);
  const colors = useThemeColors();
  const anim = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(1)).current;
  const lastId = useRef(0);

  useEffect(() => {
    if (!message) {
      progress.stopAnimation();
      return;
    }
    if (id === lastId.current) return;
    lastId.current = id;
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 160,
      useNativeDriver: true,
    }).start();
    progress.stopAnimation();
    progress.setValue(1);
    Animated.timing(progress, {
      toValue: 0,
      duration: durationMs,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();
  }, [message, id, durationMs, anim, progress]);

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
  const progressColor =
    kind === "success"
      ? colors.primary
      : kind === "error"
        ? colors.notification
        : colors.foreground;

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: insets.bottom + 78,
        paddingHorizontal: 16,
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
          width: "100%",
          maxWidth: 340,
          alignItems: "center",
        }}
      >
        <View
          pointerEvents="box-none"
          style={{ maxWidth: "100%" }}
          className="flex-row items-center gap-2 rounded-md bg-popover px-4 py-2.5 shadow-lg"
        >
          <OutlineProgress
            progress={progress}
            radius={TOAST_RADIUS}
            color={progressColor}
            trackColor={colors.border}
            trackOpacity={0.8}
            strokeWidth={1.5}
          />
          <View
            pointerEvents="none"
            className="min-w-0 flex-shrink flex-row items-center gap-2"
          >
            <Icon as={icon} size={16} className={iconClass} />
            <Text className="flex-shrink text-foreground text-[13px] leading-[18px] font-semibold">
              {message}
            </Text>
          </View>
          <TouchableOpacity
            onPress={hide}
            activeOpacity={0.7}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Dismiss notification"
            focusable
            className="shrink-0 items-center justify-center rounded-full p-0.5"
          >
            <Icon as={X} size={14} className="text-muted-foreground" />
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
};

export default ToastHost;

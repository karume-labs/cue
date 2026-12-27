import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Info,
} from "lucide-react-native";
import { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import OutlineProgress from "@/components/ui/outline-progress";
import { Text } from "@/components/ui/text";
import { useToastStore } from "@/features/shared/store/toastStore";
import { useThemeColors } from "@/lib/useThemeColors";

const TOAST_RADIUS = 14;
const TOAST_MAX_WIDTH = 340;

// The single toast layer. It sits above every screen near the bottom edge and
// stays only as wide as its message needs, up to a readable maximum.
// A plain toast is a status note: flat, no shadow and no buttons. A toast with
// an action is a button: it has a primary outline, a shadow and a labelled
// action pill with a chevron, so a tap clearly has a result.
const ToastHost = () => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const message = useToastStore((state) => state.message);
  const kind = useToastStore((state) => state.kind);
  const id = useToastStore((state) => state.id);
  const durationMs = useToastStore((state) => state.durationMs);
  const action = useToastStore((state) => state.action);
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
  const maxWidth = Math.min(TOAST_MAX_WIDTH, width - 32);

  const body = (
    <>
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
    </>
  );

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
        pointerEvents="box-none"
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
          maxWidth,
          alignItems: "center",
        }}
      >
        {action ? (
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              const next = action;
              hide();
              next.onPress();
            }}
            accessibilityRole="button"
            accessibilityLabel={`${message}. ${action.label}`}
            style={{ maxWidth, alignSelf: "center" }}
            className="flex-row items-center gap-2 rounded-md border border-primary/40 bg-popover px-3 py-2 shadow-lg"
          >
            {body}
            <View
              pointerEvents="none"
              className="shrink-0 flex-row items-center gap-0.5 rounded-xs border border-primary/40 bg-primary/15 px-2 py-1"
            >
              <Text className="text-primary text-[13px] leading-[18px] font-bold">
                {action.label}
              </Text>
              <Icon as={ChevronRight} size={14} className="text-primary" />
            </View>
          </TouchableOpacity>
        ) : (
          <View
            pointerEvents="none"
            style={{ maxWidth, alignSelf: "center" }}
            className="flex-row items-center gap-2 rounded-md border border-border/60 bg-popover px-3 py-2"
          >
            {body}
          </View>
        )}
      </Animated.View>
    </View>
  );
};

export default ToastHost;

import {
  AlertCircle,
  CheckCircle2,
  Info,
  TriangleAlert,
} from "lucide-react-native";
import { useEffect, useRef } from "react";
import { Animated, Easing, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { OutlineProgress } from "@/components/ui/OutlineProgress";
import { Text } from "@/components/ui/Text";
import {
  TOAST_IN_MS,
  TOAST_OUT_MS,
  TOAST_RADIUS,
} from "@/components/ui/toast-constants";
import type { ToastItem } from "@/features/shared/store/toast-store";
import { useThemeColors } from "@/lib/use-theme-colors";

// One toast. A plain toast is a status note: flat, no shadow and no buttons.
// A toast with an action is a button: it has a primary outline, a shadow and a
// labelled action pill with a chevron, so a tap clearly has a result. It fades
// in on mount, counts down its own time, and fades out when it leaves the
// stack before it unmounts.
export interface ToastRowProps {
  toast: ToastItem;
  visible: boolean;
  maxWidth: number;
  onDismiss: (id: number) => void;
  onGone: (id: number) => void;
}

export const ToastRowState = ({
  toast,
  visible,
  maxWidth,
  onDismiss,
  onGone,
}: ToastRowProps) => {
  const colors = useThemeColors();
  const anim = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(1)).current;
  const goneRef = useRef(false);

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: TOAST_IN_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
    Animated.timing(progress, {
      toValue: 0,
      duration: toast.durationMs,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();
    return () => {
      anim.stopAnimation();
      progress.stopAnimation();
    };
  }, [anim, progress, toast.durationMs]);

  useEffect(() => {
    if (visible) return;
    // The store dropped this toast: fade it out, then remove the row.
    progress.stopAnimation();
    Animated.timing(anim, {
      toValue: 0,
      duration: TOAST_OUT_MS,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished || goneRef.current) return;
      goneRef.current = true;
      onGone(toast.id);
    });
  }, [visible, anim, progress, onGone, toast.id]);

  const icon =
    toast.kind === "success"
      ? CheckCircle2
      : toast.kind === "error"
        ? AlertCircle
        : toast.kind === "warning"
          ? TriangleAlert
          : Info;
  const iconClass =
    toast.kind === "success"
      ? "text-primary"
      : toast.kind === "error"
        ? "text-destructive"
        : "text-foreground";
  // The error icon keeps the error colour; the timer outline stays dim so it
  // does not read as a destructive action.
  const progressColor =
    toast.kind === "success"
      ? colors.primary
      : toast.kind === "error"
        ? colors.mutedForeground
        : colors.foreground;

  const statusIcon = <Icon as={icon} size={16} className={iconClass} />;
  const message = (
    <Text className="flex-shrink text-foreground text-[13px] leading-[18px] font-semibold">
      {toast.message}
    </Text>
  );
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
        {/* An action toast is a button, so its icon sits after the label. */}
        {toast.action ? (
          <>
            {message}
            {statusIcon}
          </>
        ) : (
          <>
            {statusIcon}
            {message}
          </>
        )}
      </View>
    </>
  );
  return { anim, body, maxWidth, onDismiss, toast, visible };
};

export const useToastRowState = ToastRowState;

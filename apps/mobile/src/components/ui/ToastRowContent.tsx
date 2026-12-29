import { ChevronRight } from "lucide-react-native";
import { Animated, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { useToastRowState } from "@/components/ui/ToastRowState";

interface ToastRowContentProps {
  state: ReturnType<typeof useToastRowState>;
}

export const ToastRowContent = ({ state }: ToastRowContentProps) => {
  const { anim, body, maxWidth, onDismiss, toast, visible } = state;
  return (
    <Animated.View
      pointerEvents={visible ? "box-none" : "none"}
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
      {toast.action ? (
        <TouchableOpacity
          activeOpacity={0.75}
          disabled={!visible}
          onPress={() => {
            const next = toast.action;
            if (!next) return;
            onDismiss(toast.id);
            next.onPress();
          }}
          accessibilityRole="button"
          accessibilityLabel={`${toast.message} ${toast.action.label}`}
          style={{ maxWidth, alignSelf: "center" }}
          className="flex-row items-center gap-2 rounded-md border border-primary/40 bg-popover px-3 py-2 shadow-lg"
        >
          {body}
          <View
            pointerEvents="none"
            className="shrink-0 flex-row items-center gap-0.5 rounded-xs border border-primary/40 bg-primary/15 px-2 py-1"
          >
            <Text className="text-primary text-[13px] leading-[18px] font-bold">
              {toast.action.label}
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
  );
};

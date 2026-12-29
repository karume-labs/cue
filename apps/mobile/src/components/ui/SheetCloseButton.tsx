import { X } from "lucide-react-native";
import type { ForwardedRef } from "react";
import { TouchableOpacity } from "react-native";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";

export const dismissSheet = (ref: ForwardedRef<BottomSheetModal>) => {
  if (ref && typeof ref === "object") ref.current?.dismiss();
};

interface SheetCloseButtonProps {
  onPress: () => void;
  label?: string;
  className?: string;
  accessibilityLabel?: string;
}

// Dim, full-width sheet action, the same weight as the Download button next
// to Play. Every bottom sheet ends with one so it can be closed by a button.
export const SheetCloseButton = ({
  onPress,
  label = "Close",
  className = "",
  accessibilityLabel,
}: SheetCloseButtonProps) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.75}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel ?? label}
    className={`h-12 flex-row items-center justify-center gap-2 rounded-md bg-muted px-4 ${className}`}
  >
    <Text className="text-foreground text-[15px] leading-[22px] font-bold">
      {label}
    </Text>
    <Icon as={X} size={18} className="text-foreground" />
  </TouchableOpacity>
);

import { TouchableOpacity } from "react-native";
import { Text } from "@/components/ui/Text";

interface MomentsEmptyButtonProps {
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  className?: string;
}

export const MomentsEmptyButton = ({
  label,
  accessibilityLabel,
  onPress,
  className = "mt-2",
}: MomentsEmptyButtonProps) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.7}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
    className={`${className} min-h-10 px-4 justify-center rounded-md bg-primary`}
  >
    <Text className="text-[13px] leading-[18px] font-bold text-primary-foreground">
      {label}
    </Text>
  </TouchableOpacity>
);

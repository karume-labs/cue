import { ChevronRight } from "lucide-react-native";
import { TouchableOpacity } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";

interface SeeMoreButtonProps {
  onPress: () => void;
  accessibilityLabel: string;
}

// The small "See more" button in a shelf header. It opens the full list behind
// the shelf. One component keeps the shape and label the same everywhere.
export const SeeMoreButton = ({
  onPress,
  accessibilityLabel,
}: SeeMoreButtonProps) => (
  <TouchableOpacity
    onPress={onPress}
    hitSlop={8}
    activeOpacity={0.7}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
    className="flex-row items-center gap-0.5 rounded-xs border border-border/60 bg-muted/40 px-3 py-1.5"
  >
    <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
      See more
    </Text>
    <Icon as={ChevronRight} size={14} className="text-muted-foreground" />
  </TouchableOpacity>
);

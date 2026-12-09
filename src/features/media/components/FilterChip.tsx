import { TouchableOpacity } from "react-native";
import { Text } from "@/components/ui/text";

interface FilterChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

// Chip: 36 high, radius 18, from the design system.
export const FilterChip = ({ label, selected, onPress }: FilterChipProps) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.7}
    className={`flex-1 h-9 rounded-[18px] justify-center items-center border ${
      selected
        ? "bg-primary/15 border-primary/30"
        : "bg-muted/50 border-border/60"
    }`}
  >
    <Text
      className={`text-[13px] leading-[18px] font-semibold ${
        selected ? "text-primary" : "text-muted-foreground"
      }`}
    >
      {label}
    </Text>
  </TouchableOpacity>
);

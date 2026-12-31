import { TouchableOpacity } from "react-native";
import { Badge } from "@/components/ui/Badge";
import { Text } from "@/components/ui/Text";

interface SearchFilterChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

export const SearchFilterChip = ({
  label,
  selected,
  onPress,
}: SearchFilterChipProps) => (
  <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
    <Badge
      variant={selected ? "default" : "outline"}
      className={
        selected
          ? "min-h-9 px-4 rounded-xs"
          : "min-h-9 px-4 rounded-xs border-border/50"
      }
    >
      <Text className="text-[15px] leading-[22px]">{label}</Text>
    </Badge>
  </TouchableOpacity>
);

import { TouchableOpacity, View } from "react-native";
import { Text } from "@/components/ui/Text";
import type {
  HistoryViewMode,
  HistoryViewOption,
} from "@/features/history/history";

interface HistoryViewChipsProps {
  options: HistoryViewOption[];
  value: HistoryViewMode;
  onChange: (value: HistoryViewMode) => void;
}

export const HistoryViewChips: React.FC<HistoryViewChipsProps> = ({
  options,
  value,
  onChange,
}) => (
  <View className="flex-row flex-wrap items-center gap-1.5 mt-2">
    {options.map((option) => {
      const selected = option.value === value;
      return (
        <TouchableOpacity
          key={option.value}
          onPress={() => onChange(option.value)}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={`Show this title as ${option.label}`}
          accessibilityState={{ selected }}
          className={`px-2 py-1 rounded-md border ${
            selected
              ? "bg-primary/15 border-primary/40"
              : "bg-muted/50 border-border/50"
          }`}
        >
          <Text
            className={`text-[11px] leading-[15px] font-semibold ${
              selected ? "text-primary" : "text-muted-foreground"
            }`}
          >
            {option.label}
          </Text>
        </TouchableOpacity>
      );
    })}
  </View>
);

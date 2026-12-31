import { TouchableOpacity, View } from "react-native";
import { Text } from "@/components/ui/Text";
import { formatTime } from "@/lib/format";

export const STEPS = [-5, -1, 1, 5];

export interface MomentSheetRangeRowProps {
  label: string;
  value: number | null;
  onAdjust: (delta: number) => void;
  disabled?: boolean;
  accessibilityLabel: string;
}

export const MomentSheetRangeRow = ({
  label,
  value,
  onAdjust,
  disabled,
  accessibilityLabel,
}: MomentSheetRangeRowProps) => (
  <View className="flex-row items-center justify-between">
    <Text className="text-muted-foreground text-[13px] leading-[18px] w-9">
      {label}
    </Text>
    <Text className="text-foreground font-semibold text-[15px] leading-[22px] flex-1 text-center">
      {value != null ? formatTime(value) : "Not set"}
    </Text>
    <View className="flex-row gap-1">
      {STEPS.map((step) => {
        const off = disabled || value == null;
        return (
          <TouchableOpacity
            key={`${accessibilityLabel}-${step}`}
            onPress={() => onAdjust(step)}
            disabled={off}
            accessibilityRole="button"
            accessibilityLabel={`${accessibilityLabel} ${step > 0 ? "add" : "subtract"} ${Math.abs(step)} seconds`}
            className={`h-8 w-9 rounded-xs items-center justify-center ${
              off ? "bg-muted/40" : "bg-muted border border-border/60"
            }`}
          >
            <Text
              className={`text-[13px] leading-[18px] font-semibold ${
                off ? "text-muted-foreground/50" : "text-foreground"
              }`}
            >
              {step > 0 ? `+${step}` : step}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  </View>
);

export const RangeRow = MomentSheetRangeRow;

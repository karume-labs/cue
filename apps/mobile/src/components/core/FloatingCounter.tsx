import type React from "react";
import { TouchableOpacity } from "react-native";
import { Text } from "@/components/ui/Text";
import { SHADOW } from "@/lib/colors";

const SIZE = 56;

interface FloatingCounterProps {
  /** The number to show. Nothing is drawn at 0 or below. */
  count: number;
  onPress: () => void;
  bottom: number;
  accessibilityLabel: string;
}

/** The number shown on the FAB, capped at 99+. */
export const counterText = (count: number): string =>
  count > 99 ? "99+" : String(Math.max(0, count));

// A round floating button that carries a count. The size is fixed and the
// digits sit in a fixed-width box with tabular figures, so a changing number
// never resizes or shifts the button. At 0 it draws nothing.
export const FloatingCounter: React.FC<FloatingCounterProps> = ({
  count,
  onPress,
  bottom,
  accessibilityLabel,
}) => {
  if (count <= 0) return null;
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className="absolute right-5 items-center justify-center rounded-full bg-primary"
      style={{
        bottom,
        width: SIZE,
        height: SIZE,
        borderRadius: SIZE / 2,
        elevation: 8,
        shadowColor: SHADOW,
        shadowOpacity: 0.35,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
      }}
    >
      <Text
        numberOfLines={1}
        className="text-primary-foreground font-bold"
        style={{
          width: SIZE,
          fontSize: 18,
          lineHeight: 22,
          textAlign: "center",
          includeFontPadding: false,
          fontVariant: ["tabular-nums"],
        }}
      >
        {counterText(count)}
      </Text>
    </TouchableOpacity>
  );
};

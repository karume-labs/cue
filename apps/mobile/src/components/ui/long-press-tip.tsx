import type React from "react";
import { type StyleProp, View, type ViewStyle } from "react-native";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

interface LongPressTipProps {
  /** The label to show, or null when no label is active. */
  tip: string | null;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

// One label look for every icon-only player control. Position it near the
// control it describes, and let the parent decide the placement.
const LongPressTip: React.FC<LongPressTipProps> = ({
  tip,
  className,
  style,
}) => {
  if (!tip) return null;
  return (
    <View
      pointerEvents="none"
      className={cn("absolute z-50 items-center", className)}
      style={style}
    >
      <Text className="rounded-md bg-black/90 px-3 py-1.5 text-[13px] leading-[18px] text-white border border-white/20">
        {tip}
      </Text>
    </View>
  );
};

export { LongPressTip };
export type { LongPressTipProps };

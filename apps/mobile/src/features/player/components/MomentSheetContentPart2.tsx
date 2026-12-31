import { ChevronDown, Pin, X } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { RangeRow } from "@/features/player/components/MomentSheetRangeRow";
import type { useMomentSheetState } from "@/features/player/components/MomentSheetState";
import { formatTime } from "@/lib/format";

interface MomentSheetContentPart2Props {
  state: ReturnType<typeof useMomentSheetState>;
}

export const MomentSheetContentPart2 = ({
  state,
}: MomentSheetContentPart2Props) => {
  const {
    currentTime,
    duration,
    endSeconds,
    exporting,
    length,
    onAdjustEnd,
    onAdjustStart,
    onCancel,
    onMinimise,
    onSetEndHere,
    recording,
    startSeconds,
  } = state;
  return (
    <>
      <View className="flex-row items-center justify-between mb-1">
        <View className="flex-row items-center gap-2">
          <Icon as={Pin} size={18} className="text-foreground" />
          <Text className="text-[20px] leading-[26px] font-bold text-foreground">
            Moment
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          {recording && (
            <TouchableOpacity
              onPress={onMinimise}
              accessibilityRole="button"
              accessibilityLabel="Minimise the moment and keep recording"
              className="flex-row items-center gap-1 rounded-md border border-border px-2 py-1"
            >
              <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
                Minimise
              </Text>
              <Icon as={ChevronDown} size={14} className="text-foreground" />
            </TouchableOpacity>
          )}
          <HelpTouchable
            onPress={onCancel}
            help={HELP.momentCancel}
            accessibilityLabel="Cancel the moment"
            accessibilityRole="button"
            className="size-9 items-center justify-center rounded-xs bg-muted"
          >
            <Icon as={X} size={16} className="text-foreground" />
          </HelpTouchable>
        </View>
      </View>

      <Text className="text-[13px] leading-[18px] text-muted-foreground mb-3">
        {formatTime(startSeconds)}
        {endSeconds != null ? ` → ${formatTime(endSeconds)}` : " → not set"}
        {length != null ? ` · ${formatTime(length)}` : ""}
        {duration > 0 ? ` · video ${formatTime(duration)}` : ""}
      </Text>

      {/* Compact range card: From/To rows with ±1s and ±5s steps. */}
      <View className="rounded-md border border-border/60 bg-muted/30 px-3 py-2.5 gap-2">
        <RangeRow
          label="From"
          value={startSeconds}
          onAdjust={onAdjustStart}
          disabled={exporting}
          accessibilityLabel="From"
        />
        <RangeRow
          label="To"
          value={endSeconds}
          onAdjust={onAdjustEnd}
          disabled={exporting}
          accessibilityLabel="To"
        />
      </View>

      <TouchableOpacity
        onPress={onSetEndHere}
        disabled={exporting}
        accessibilityRole="button"
        accessibilityLabel="Set the end at the current moment"
        className="h-10 rounded-md border border-border bg-muted/40 items-center justify-center mt-2"
      >
        <Text className="text-foreground text-[14px] leading-[20px] font-semibold">
          Set end here · {formatTime(currentTime)}
        </Text>
      </TouchableOpacity>
    </>
  );
};

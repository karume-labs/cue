import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import { Pin, X } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { useMomentEditSheetState } from "@/features/moments/MomentEditSheetState";
import { RangeRow } from "@/features/moments/MomentEditSheetState";
import { PLACEHOLDER } from "@/lib/colors";
import { formatTime } from "@/lib/format";
import { useInputFocus } from "@/lib/use-input-focus";
import { useSelectionForeground } from "@/lib/use-selection-foreground";
import { useThemeColors } from "@/lib/use-theme-colors";

interface MomentEditSheetContentPart2Props {
  state: ReturnType<typeof useMomentEditSheetState>;
}

export const MomentEditSheetContentPart2 = ({
  state,
}: MomentEditSheetContentPart2Props) => {
  const {
    adjustEnd,
    adjustStart,
    moment,
    end,
    exporting,
    isPhoto,
    length,
    message,
    note,
    noteY,
    onClose,
    setNote,
    start,
  } = state;
  const colors = useThemeColors();
  const selectionHandlers = useSelectionForeground();
  const focusHandlers = useInputFocus(undefined, selectionHandlers.onBlur);
  return (
    <>
      <View className="flex-row items-center justify-between mb-1">
        <View className="flex-row items-center gap-2">
          <Icon as={Pin} size={18} className="text-foreground" />
          <Text className="text-[20px] leading-[26px] font-bold text-foreground">
            Edit moment
          </Text>
        </View>
        <TouchableOpacity
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close moment editor"
          className="size-9 items-center justify-center rounded-xs bg-muted"
        >
          <Icon as={X} size={16} className="text-foreground" />
        </TouchableOpacity>
      </View>

      {moment ? (
        <>
          <Text
            numberOfLines={2}
            className="text-[15px] leading-[22px] font-semibold text-foreground mb-0.5"
          >
            {moment.title}
          </Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground mb-3">
            {isPhoto
              ? `Photo at ${formatTime(moment.startSeconds)}`
              : `${formatTime(start)} → ${formatTime(end)} · ${formatTime(length)}`}
          </Text>

          {!isPhoto && (
            <View className="rounded-md border border-border/60 bg-muted/30 px-3 py-2.5 gap-2">
              <RangeRow
                label="From"
                value={start}
                onAdjust={adjustStart}
                disabled={exporting}
                accessibilityLabel="From"
              />
              <RangeRow
                label="To"
                value={end}
                onAdjust={adjustEnd}
                disabled={exporting}
                accessibilityLabel="To"
              />
            </View>
          )}

          <BottomSheetTextInput
            value={note}
            onChangeText={setNote}
            onLayout={(event) => {
              noteY.current = event.nativeEvent.layout.y;
            }}
            placeholder="What happens here?"
            placeholderTextColor={PLACEHOLDER}
            multiline
            selectionColor={colors.primary}
            cursorColor={colors.primary}
            onFocus={focusHandlers.onFocus}
            onBlur={focusHandlers.onBlur}
            onSelectionChange={selectionHandlers.onSelectionChange}
            className={`mt-3 bg-muted border ${focusHandlers.focused ? "border-primary" : "border-border/60"} rounded-md px-3 py-2 text-foreground text-[15px] leading-[22px] min-h-20`}
            style={{ textAlignVertical: "top" }}
            accessibilityLabel="Moment note"
          />

          {!isPhoto && moment.path ? (
            <Text className="mt-2 text-[13px] leading-[18px] text-muted-foreground">
              Save cuts a new video for this range. Keep moment saves the times
              and note without cutting a new file.
            </Text>
          ) : null}

          {message && (
            <Text
              className="text-muted-foreground text-[13px] leading-[18px] mt-2 text-center"
              accessibilityLiveRegion="polite"
            >
              {message}
            </Text>
          )}
        </>
      ) : null}
    </>
  );
};

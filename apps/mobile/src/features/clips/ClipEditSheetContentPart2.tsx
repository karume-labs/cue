import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import { Scissors, X } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { useClipEditSheetState } from "@/features/clips/ClipEditSheetState";
import { RangeRow } from "@/features/clips/ClipEditSheetState";
import { PLACEHOLDER, PRIMARY } from "@/lib/colors";
import { formatTime } from "@/lib/format";

interface ClipEditSheetContentPart2Props {
  state: ReturnType<typeof useClipEditSheetState>;
}

export const ClipEditSheetContentPart2 = ({
  state,
}: ClipEditSheetContentPart2Props) => {
  const {
    adjustEnd,
    adjustStart,
    clip,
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
  return (
    <>
      <View className="flex-row items-center justify-between mb-1">
        <View className="flex-row items-center gap-2">
          <Icon as={Scissors} size={18} className="text-foreground" />
          <Text className="text-[20px] leading-[26px] font-bold text-foreground">
            Edit clip
          </Text>
        </View>
        <TouchableOpacity
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close clip editor"
          className="size-9 items-center justify-center rounded-xs bg-muted"
        >
          <Icon as={X} size={16} className="text-foreground" />
        </TouchableOpacity>
      </View>

      {clip ? (
        <>
          <Text
            numberOfLines={2}
            className="text-[15px] leading-[22px] font-semibold text-foreground mb-0.5"
          >
            {clip.title}
          </Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground mb-3">
            {isPhoto
              ? `Photo at ${formatTime(clip.startSeconds)}`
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
            selectionColor={PRIMARY}
            cursorColor={PRIMARY}
            className="mt-3 bg-muted border border-border/60 rounded-md px-3 py-2 text-foreground text-[15px] leading-[22px] min-h-20"
            style={{ textAlignVertical: "top" }}
            accessibilityLabel="Clip note"
          />

          {!isPhoto && clip.path ? (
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

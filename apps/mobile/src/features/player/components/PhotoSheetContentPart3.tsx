import { TouchableOpacity, View } from "react-native";
import { Text } from "@/components/ui/Text";
import type { usePhotoSheetState } from "@/features/player/components/PhotoSheetState";
import {
  MAX_OFFSET,
  STEP_SECONDS,
} from "@/features/player/components/photo-sheet-state-values";
import { formatTime } from "@/lib/format";

interface PhotoSheetContentPart3Props {
  state: ReturnType<typeof usePhotoSheetState>;
}

export const PhotoSheetContentPart3 = ({
  state,
}: PhotoSheetContentPart3Props) => {
  const { activeCue, jumpLine, offset, setOffset, shiftOffset, targetTime } =
    state;
  return (
    <>
      <View className="flex-row items-center justify-between mb-2">
        <TouchableOpacity
          onPress={() => shiftOffset(-STEP_SECONDS)}
          disabled={offset <= -MAX_OFFSET}
          accessibilityLabel={`Look ${STEP_SECONDS} seconds back`}
          className={`h-9 px-3 rounded-xs items-center justify-center ${offset <= -MAX_OFFSET ? "bg-muted/40" : "bg-muted border border-border/60"}`}
        >
          <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
            −{STEP_SECONDS}s
          </Text>
        </TouchableOpacity>
        <View className="items-center">
          <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
            {formatTime(Math.max(0, targetTime))}
          </Text>
          <Text className="text-muted-foreground text-[12px] leading-[16px]">
            {offset === 0
              ? "At the frame"
              : `${offset > 0 ? "+" : ""}${offset.toFixed(1)}s from the frame`}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => shiftOffset(STEP_SECONDS)}
          disabled={offset >= MAX_OFFSET}
          accessibilityLabel={`Look ${STEP_SECONDS} seconds forward`}
          className={`h-9 px-3 rounded-xs items-center justify-center ${offset >= MAX_OFFSET ? "bg-muted/40" : "bg-muted border border-border/60"}`}
        >
          <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
            +{STEP_SECONDS}s
          </Text>
        </TouchableOpacity>
      </View>

      <View className="rounded-md border border-border/60 bg-muted/40 p-3 min-h-16 justify-center">
        <Text className="text-foreground text-[15px] leading-[22px] text-center">
          {activeCue ? activeCue.text : "No subtitle line at this moment."}
        </Text>
      </View>

      <View className="flex-row items-center gap-2 mt-2">
        <TouchableOpacity
          onPress={() => jumpLine(-1)}
          accessibilityLabel="Previous subtitle line"
          className="flex-1 h-10 rounded-md bg-muted border border-border/60 items-center justify-center"
        >
          <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
            Previous line
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setOffset(0)}
          accessibilityLabel="Back to the frame"
          className="h-10 px-3 rounded-md bg-muted border border-border/60 items-center justify-center"
        >
          <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
            Frame
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => jumpLine(1)}
          accessibilityLabel="Next subtitle line"
          className="flex-1 h-10 rounded-md bg-muted border border-border/60 items-center justify-center"
        >
          <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
            Next line
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );
};

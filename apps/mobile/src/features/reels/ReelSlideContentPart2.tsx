import { Play } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import type { useReelSlideState } from "@/features/reels/use-reel-slide-state";
import { formatTime } from "@/lib/format";

interface ReelSlideContentPart2Props {
  state: ReturnType<typeof useReelSlideState>;
}

export const ReelSlideContentPart2 = ({
  state,
}: ReelSlideContentPart2Props) => {
  const {
    bottomOffset,
    elapsed,
    ended,
    entry,
    fullLabel,
    isPhoto,
    onWatchFull,
    total,
  } = state;
  return (
    <>
      {ended && fullLabel ? (
        <View
          pointerEvents="box-none"
          className="absolute inset-0 items-center justify-center px-8"
        >
          <View
            className="items-center rounded-lg border border-white/15 bg-black/75 px-5 py-4"
            style={{ gap: 10, maxWidth: 320 }}
          >
            <Text className="text-[13px] leading-[18px] font-semibold text-white/80">
              End of moment
            </Text>
            <HelpTouchable
              help={HELP.reelWatchFull}
              onPress={() => onWatchFull(entry)}
              accessibilityRole="button"
              accessibilityLabel={fullLabel}
              className="h-11 flex-row items-center gap-2 rounded-md bg-primary px-4"
            >
              <Text className="text-[14px] leading-[20px] font-bold text-primary-foreground">
                {fullLabel}
              </Text>
              <Icon
                as={Play}
                size={16}
                className="text-primary-foreground fill-primary-foreground"
              />
            </HelpTouchable>
          </View>
        </View>
      ) : null}

      {/* Details: what this moment is, the words saved with it, its category,
          and how long it runs. */}
      <View
        pointerEvents="none"
        className="absolute left-4 right-20"
        style={{ bottom: bottomOffset, gap: 4 }}
      >
        {entry.label && (
          <Text className="text-[13px] leading-[18px] font-semibold text-primary">
            {entry.label}
          </Text>
        )}
        <Text
          numberOfLines={1}
          className="text-[19px] leading-[26px] font-bold text-white"
        >
          {entry.title}
        </Text>
        {entry.note ? (
          <Text
            numberOfLines={2}
            className="text-[14px] leading-[20px] text-white/90"
          >
            {entry.note}
          </Text>
        ) : null}
        <View
          className="flex-row items-center"
          style={{ gap: 6, marginTop: 2 }}
        >
          {entry.categoryName && (
            <View className="rounded-md border border-white/25 bg-black/50 px-2 py-[2px]">
              <Text className="text-[12px] leading-[16px] font-semibold text-white">
                {entry.categoryName}
              </Text>
            </View>
          )}
          <Text className="text-[12px] leading-[16px] font-semibold text-white/80">
            {isPhoto
              ? "Photo"
              : `${formatTime(elapsed)} / ${formatTime(total)}`}
          </Text>
        </View>
        {!isPhoto && (
          <View className="mt-2 h-[3px] rounded-md bg-white/25 overflow-hidden">
            <View
              className="h-full rounded-md bg-primary"
              style={{
                width: `${total > 0 ? Math.min(100, (elapsed / total) * 100) : 0}%`,
              }}
            />
          </View>
        )}
      </View>
    </>
  );
};

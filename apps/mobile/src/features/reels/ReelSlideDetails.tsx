import { useState } from "react";
import { Image, View } from "react-native";
import { Text } from "@/components/ui/Text";
import { ReelSeekBadge } from "@/features/reels/ReelSeekBadge";
import type { useReelSlideState } from "@/features/reels/use-reel-slide-state";
import { formatTime } from "@/lib/format";

interface ReelSlideDetailsProps {
  state: ReturnType<typeof useReelSlideState>;
}

export const ReelSlideDetails = ({ state }: ReelSlideDetailsProps) => {
  const {
    bottomOffset,
    elapsed,
    entry,
    isPhoto,
    rangeStart,
    seek,
    showPoster,
    total,
  } = state;
  const [trackWidth, setTrackWidth] = useState(0);
  return (
    <View
      pointerEvents="none"
      className="absolute left-4 right-20"
      style={{ bottom: bottomOffset, gap: 4 }}
    >
      <View className="flex-row items-end" style={{ gap: 10 }}>
        {showPoster ? (
          <Image
            source={{ uri: showPoster }}
            resizeMode="cover"
            className="w-12 h-[68px] rounded-md bg-white/10"
          />
        ) : null}
        <View className="flex-1" style={{ gap: 4 }}>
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
        </View>
      </View>
      <View
        className="flex-row flex-wrap items-center"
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
          {isPhoto ? "Photo" : `${formatTime(elapsed)} / ${formatTime(total)}`}
        </Text>
        {entry.rewatchCount ? (
          <Text className="text-[12px] leading-[16px] font-semibold text-white/80">
            Rewatched {entry.rewatchCount}×
          </Text>
        ) : null}
      </View>
      {!isPhoto && (
        <View
          className="relative mt-2"
          style={{ height: 3 }}
          onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
        >
          <View className="h-[3px] rounded-md bg-white/25 overflow-hidden">
            <View
              className="h-full rounded-md bg-primary"
              style={{
                width: `${total > 0 ? Math.min(100, (elapsed / total) * 100) : 0}%`,
              }}
            />
          </View>
          <ReelSeekBadge
            trackWidth={trackWidth}
            rangeStart={rangeStart}
            total={total}
            seekTarget={seek.seekTarget}
            seekDelta={seek.seekDelta}
            seekDirection={seek.seekDirection}
            seekPillAnim={seek.seekPillAnim}
            seekPillProgress={seek.seekPillProgress}
          />
        </View>
      )}
    </View>
  );
};

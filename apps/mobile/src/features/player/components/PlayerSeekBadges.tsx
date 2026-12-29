import { View } from "react-native";
import { Text } from "@/components/ui/Text";
import type { PlayerControlsProps } from "@/features/player/components/player-controls-types";
import { SeekPill } from "@/features/player/components/SeekPill";
import type { usePlayerScrubState } from "@/features/player/hooks/use-player-scrub-state";
import { formatTime } from "@/lib/format";

interface PlayerSeekBadgesProps {
  controls: PlayerControlsProps;
  scrub: ReturnType<typeof usePlayerScrubState>;
}

export const PlayerSeekBadges: React.FC<PlayerSeekBadgesProps> = ({
  controls,
  scrub,
}) => {
  const {
    seekTarget,
    seekDelta = 0,
    seekDirection = "forward",
    seekPillAnim,
    seekPillProgress,
  } = controls;
  const {
    scrubbing,
    scrubTime,
    scrubBadgeLeft,
    seekBadgeLeft,
    setScrubBadgeWidth,
    setSeekBadgeWidth,
  } = scrub;

  return (
    <>
      {/* The seeked time rides on the timeline itself, like YouTube's
          round time badge: centered on the scrub point over the bar. */}
      {scrubbing && (
        <View
          pointerEvents="none"
          onLayout={(event) =>
            setScrubBadgeWidth(event.nativeEvent.layout.width)
          }
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: scrubBadgeLeft,
            justifyContent: "center",
            zIndex: 20,
            elevation: 20,
          }}
        >
          <View className="h-7 min-w-7 items-center justify-center rounded-full bg-primary px-2">
            <Text className="text-primary-foreground text-[13px] leading-[18px] font-bold">
              {formatTime(scrubTime)}
            </Text>
          </View>
        </View>
      )}

      {/* Seek badge: compact delta with an outline countdown, sitting on
          the timeline at the target time. */}
      {seekTarget != null && seekPillAnim && seekPillProgress && (
        <View
          pointerEvents="none"
          onLayout={(event) =>
            setSeekBadgeWidth(event.nativeEvent.layout.width)
          }
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: seekBadgeLeft,
            justifyContent: "center",
            zIndex: 30,
            elevation: 30,
          }}
        >
          <SeekPill
            anim={seekPillAnim}
            progress={seekPillProgress}
            delta={seekDelta}
            direction={seekDirection}
          />
        </View>
      )}
    </>
  );
};

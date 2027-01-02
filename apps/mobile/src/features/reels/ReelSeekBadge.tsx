import { useState } from "react";
import type { Animated } from "react-native";
import { View } from "react-native";
import { SeekPill } from "@/features/player/components/SeekPill";
import type { SeekDirection } from "@/features/player/hooks/use-seek-gestures";

interface ReelSeekBadgeProps {
  trackWidth: number;
  rangeStart: number;
  total: number;
  seekTarget: number | null;
  seekDelta: number;
  seekDirection: SeekDirection;
  seekPillAnim: Animated.Value;
  seekPillProgress: Animated.Value;
}

// The player's seek badge on the reel timeline: it sits over the progress bar
// at the target time and counts down after the gesture ends.
export const ReelSeekBadge = ({
  trackWidth,
  rangeStart,
  total,
  seekTarget,
  seekDelta,
  seekDirection,
  seekPillAnim,
  seekPillProgress,
}: ReelSeekBadgeProps) => {
  const [badgeWidth, setBadgeWidth] = useState(72);
  if (seekTarget == null || trackWidth <= 0 || total <= 0) return null;
  const fraction = Math.min(1, Math.max(0, (seekTarget - rangeStart) / total));
  const left = Math.max(
    0,
    Math.min(trackWidth - badgeWidth, fraction * trackWidth - badgeWidth / 2),
  );
  return (
    <View
      pointerEvents="none"
      onLayout={(event) => setBadgeWidth(event.nativeEvent.layout.width)}
      style={{
        position: "absolute",
        left,
        bottom: 10,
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
  );
};

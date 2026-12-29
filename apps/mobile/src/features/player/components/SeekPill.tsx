import { Play } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { Animated, View } from "react-native";
import { Badge } from "@/components/ui/Badge";
import { OutlineProgress } from "@/components/ui/OutlineProgress";
import { Text } from "@/components/ui/Text";
import type { SeekDirection } from "@/features/player/hooks/use-seek-gestures";
import { FOREGROUND, PRIMARY } from "@/lib/colors";

interface SeekPillProps {
  anim: Animated.Value;
  /** Remaining readout time: 1 is a full outline, 0 is an empty one. */
  progress: Animated.Value;
  delta: number;
  direction: SeekDirection;
}

// One solid arrowhead: the play triangle, turned to point the way the seek
// goes. No font characters here, so it looks the same on every device.
interface ArrowheadProps {
  backward: boolean;
  overlap?: boolean;
}

const Arrowhead = ({ backward, overlap }: ArrowheadProps) => (
  <Play
    size={13}
    color="white"
    fill="white"
    strokeWidth={0}
    style={{
      // The second head sits close to the first, the way a fast-forward mark
      // reads as one shape.
      marginLeft: overlap ? -5 : 0,
      ...(backward ? { transform: [{ rotate: "180deg" }] } : null),
    }}
  />
);

// Compact YouTube-style seek badge. It sits on the seek bar at the target
// time, springs in, pulses each time the delta ticks up, and stays for a
// moment after release while its outline empties as a countdown.
export const SeekPill = ({
  anim,
  progress,
  delta,
  direction,
}: SeekPillProps) => {
  const popAnim = useRef(new Animated.Value(0)).current;
  const prevDelta = useRef(delta);
  const isForward = direction === "forward";

  useEffect(() => {
    if (delta === prevDelta.current) return;
    prevDelta.current = delta;
    popAnim.setValue(0);
    Animated.sequence([
      Animated.timing(popAnim, {
        toValue: 1,
        duration: 110,
        useNativeDriver: true,
      }),
      Animated.timing(popAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();
  }, [delta, popAnim]);

  const absDelta = Math.abs(delta);
  const label =
    absDelta >= 60
      ? `${Math.floor(absDelta / 60)}:${(absDelta % 60)
          .toString()
          .padStart(2, "0")}`
      : `${absDelta}s`;

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        opacity: anim,
        transform: [
          {
            scale: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.6, 1],
            }),
          },
        ],
      }}
    >
      <Animated.View
        style={{
          transform: [
            {
              scale: popAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.15],
              }),
            },
          ],
        }}
      >
        <Badge
          variant="secondary"
          className="relative overflow-hidden rounded-full border-white/20 bg-black/75 px-2.5 py-1"
        >
          <OutlineProgress
            progress={progress}
            radius={14}
            color={PRIMARY}
            trackColor={FOREGROUND}
            trackOpacity={0.25}
            strokeWidth={1.5}
          />
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 6,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Arrowhead backward={!isForward} />
              <Arrowhead backward={!isForward} overlap />
            </View>
            <Text className="text-white text-[14px] leading-[18px] font-bold">
              {label}
            </Text>
          </View>
        </Badge>
      </Animated.View>
    </Animated.View>
  );
};

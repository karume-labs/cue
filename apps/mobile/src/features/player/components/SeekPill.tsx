import { Play } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { Animated, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Badge } from "@/components/ui/badge";
import { Text } from "@/components/ui/text";
import type { SeekDirection } from "../hooks/useSeekGestures";

interface SeekPillProps {
  anim: Animated.Value;
  delta: number;
  direction: SeekDirection;
  /** Short line under the number, e.g. the new time or "Hold to seek". */
  hint?: string;
}

// One solid arrowhead: the play triangle, turned to point the way the seek
// goes. No font characters here, so it looks the same on every device.
const Arrowhead = ({
  backward,
  overlap,
}: {
  backward: boolean;
  overlap?: boolean;
}) => (
  <Play
    size={15}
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

// YouTube-style seek readout: it appears at the top centre of the screen,
// springs in, pulses each time the delta ticks up, and stays for a moment
// after release so the amount seeked can be read.
const SeekPill = ({ anim, delta, direction, hint }: SeekPillProps) => {
  const insets = useSafeAreaInsets();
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
        position: "absolute",
        top: insets.top + 14,
        left: 0,
        right: 0,
        alignItems: "center",
        opacity: anim,
        transform: [
          {
            scale: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.6, 1],
            }),
          },
        ],
        zIndex: 20,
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
          className="bg-black/70 border-white/20 px-3 py-1.5"
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 8,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Arrowhead backward={!isForward} />
              <Arrowhead backward={!isForward} overlap />
            </View>
            <View>
              <Text className="text-white text-[15px] leading-[22px] font-bold">
                {label}
              </Text>
              {hint ? (
                <Text className="text-white/75 text-[11px] leading-[14px]">
                  {hint}
                </Text>
              ) : null}
            </View>
          </View>
        </Badge>
      </Animated.View>
    </Animated.View>
  );
};

export default SeekPill;

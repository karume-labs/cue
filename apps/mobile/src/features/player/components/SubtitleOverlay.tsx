import { useMemo } from "react";
import { Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SHADOW, withAlpha } from "@/lib/colors";
import { findActiveCue, type SubtitleCue } from "@/lib/subtitles";

export interface SubtitleOverlayProps {
  cues: SubtitleCue[];
  currentTime: number;
  delay: number;
  enabled: boolean;
  fontSize: number;
  color: string;
  backgroundOpacity: number;
  /** Percent of the screen height, measured from the bottom edge. */
  position: number;
  /** True when the video fills the screen and crops the edges. */
  isFill?: boolean;
}

// Renders the active external subtitle cue above the player's bottom control
// bar. Sits outside PlayerControls so it is always visible while playing, and
// ignores touches so it never intercepts gestures. The line stays inside the
// safe area, and fill mode lifts it higher because the picture is cropped.
export const SubtitleOverlay = ({
  cues,
  currentTime,
  delay,
  enabled,
  fontSize,
  color,
  backgroundOpacity,
  position,
  isFill = false,
}: SubtitleOverlayProps) => {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const active = useMemo(
    () => (enabled ? findActiveCue(cues, currentTime, delay) : null),
    [cues, currentTime, delay, enabled],
  );

  if (!active) return null;

  return (
    <View
      pointerEvents="none"
      className="absolute left-4 right-4 items-center"
      style={{
        // The user's position, plus a little more in fill mode because the
        // picture is cropped there.
        bottom: insets.bottom + (position / 100) * height + (isFill ? 24 : 0),
      }}
    >
      <Text
        style={{
          fontSize,
          color,
          textAlign: "center",
          fontFamily: "Inter",
          fontWeight: "500",
          backgroundColor: withAlpha(SHADOW, backgroundOpacity),
          borderRadius: 6,
          overflow: "hidden",
          paddingHorizontal: 8,
          paddingVertical: 4,
          textShadowColor: withAlpha(SHADOW, 0.9),
          textShadowOffset: { width: 1, height: 1 },
          textShadowRadius: 3,
          maxWidth: "100%",
        }}
      >
        {active.text}
      </Text>
    </View>
  );
};

import { View } from "react-native";
import type { usePlayerScrubState } from "@/features/player/hooks/use-player-scrub-state";
import { ORCHID, SEEK_TRACK } from "@/lib/colors";

interface PlayerSeekTrackProps {
  scrub: ReturnType<typeof usePlayerScrubState>;
  playableDuration: number;
}

export const PlayerSeekTrack: React.FC<PlayerSeekTrackProps> = ({
  scrub,
  playableDuration,
}) => {
  const { trackWidth, span, marks, trackInset, trackLength } = scrub;

  return (
    <>
      {/* Lighter remaining bar (full width) */}
      <View
        className="absolute rounded-md"
        style={{
          left: 0,
          top: 18,
          height: 4,
          width: "100%",
          backgroundColor: SEEK_TRACK,
        }}
      />
      {/* Buffered progress (lighter) */}
      <View
        className="absolute rounded-md bg-white/25"
        style={{
          left: 0,
          top: 18,
          height: 4,
          width: `${Math.min(100, (playableDuration / span) * 100)}%`,
        }}
      />

      {/* Moments above the bar, in the moment colour. */}
      {trackWidth > 0 && marks.length > 0 && (
        <View
          pointerEvents="none"
          style={{ position: "absolute", left: 0, right: 0, top: 0 }}
        >
          {marks.map((mark) => {
            const left = Math.max(
              trackInset,
              Math.min(
                trackInset + trackLength,
                trackInset + (mark.start / span) * trackLength,
              ),
            );
            const width = Math.max(
              3,
              Math.min(
                trackInset + trackLength - left,
                ((mark.end - mark.start) / span) * trackLength,
              ),
            );
            return (
              <View
                key={`${mark.start}-${mark.end}`}
                style={{
                  position: "absolute",
                  left,
                  top: 12,
                  width,
                  height: 3,
                  borderRadius: 2,
                  backgroundColor: ORCHID,
                  opacity: 0.9,
                }}
              />
            );
          })}
        </View>
      )}
    </>
  );
};

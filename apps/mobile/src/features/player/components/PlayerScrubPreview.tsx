import { ActivityIndicator, Image, View } from "react-native";
import { Text } from "@/components/ui/Text";
import type { usePlayerScrubState } from "@/features/player/hooks/use-player-scrub-state";
import { FOREGROUND, PRIMARY, SHADOW, withAlpha } from "@/lib/colors";
import { formatTime } from "@/lib/format";

interface PlayerScrubPreviewProps {
  scrub: ReturnType<typeof usePlayerScrubState>;
}

export const PlayerScrubPreview: React.FC<PlayerScrubPreviewProps> = ({
  scrub,
}) => {
  if (!scrub.scrubbing) return null;
  const { thumb, thumbLoading, previewWidth, previewLeft, scrubTime } = scrub;

  return (
    /* Scrub preview: follows the finger, and the video moves on release.
        The time is shown, and the mark it snapped to is named. */
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        bottom: 46,
        left: previewLeft,
        width: previewWidth,
        alignItems: "center",
      }}
    >
      <View
        style={{
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: withAlpha(FOREGROUND, 0.25),
          backgroundColor: withAlpha(SHADOW, 0.85),
          shadowColor: SHADOW,
          shadowOpacity: 0.5,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 3 },
          elevation: 8,
        }}
      >
        {thumb ? (
          <Image
            source={{ uri: thumb }}
            style={{
              width: previewWidth - 6,
              height: 68,
              borderRadius: 6,
            }}
            resizeMode="cover"
            accessibilityLabel={`Preview at ${formatTime(scrubTime)}`}
          />
        ) : (
          <View
            className="items-center justify-center bg-muted"
            style={{
              width: previewWidth - 6,
              height: 68,
              borderRadius: 6,
            }}
            accessibilityLabel="Loading the scrub preview"
          >
            {thumbLoading ? (
              <ActivityIndicator size="small" color={PRIMARY} />
            ) : null}
          </View>
        )}
        <Text
          className={`text-white font-semibold text-[13px] leading-[18px] ${thumb ? "mt-1" : ""}`}
        >
          {formatTime(scrubTime)}
        </Text>
        {scrub.marks.some((mark) => mark.start === scrubTime) && (
          <Text className="text-white/70 text-[11px] leading-[14px] text-center">
            Moment marker
          </Text>
        )}
      </View>
    </View>
  );
};

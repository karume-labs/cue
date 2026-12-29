import { Check, Plus, X } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { PhotoSheetContentPart3 } from "@/features/player/components/PhotoSheetContentPart3";
import type { usePhotoSheetState } from "@/features/player/components/PhotoSheetState";
import { Section } from "@/features/player/components/PhotoSheetState";
import { formatTime } from "@/lib/format";

interface PhotoSheetContentPart4Props {
  state: ReturnType<typeof usePhotoSheetState>;
}

export const PhotoSheetContentPart4 = ({
  state,
}: PhotoSheetContentPart4Props) => {
  const {
    activeCue,
    activeIncluded,
    cues,
    frameTime,
    included,
    selectedLines,
    setIncluded,
    toggleCue,
  } = state;
  return (
    <>
      <Text className="text-[13px] leading-[18px] text-muted-foreground mb-4">
        From the frame at {formatTime(frameTime)}. The Cue and Karume Labs logos
        are added for you.
      </Text>

      {/* Subtitle lines around the frame */}
      <Section label="Subtitle line">
        {cues.length === 0 ? (
          <Text className="text-[13px] leading-[18px] text-muted-foreground">
            No subtitle track is on. The photo saves without a subtitle.
          </Text>
        ) : (
          <>
            <PhotoSheetContentPart3 state={state} />

            {activeCue && (
              <TouchableOpacity
                onPress={() => toggleCue(activeCue)}
                accessibilityLabel={
                  activeIncluded
                    ? "Remove this line from the photo"
                    : "Add this line to the photo"
                }
                className={`h-11 rounded-md mt-2 flex-row items-center justify-center gap-2 border ${activeIncluded ? "bg-muted border-primary" : "bg-primary border-primary"}`}
              >
                <Text
                  className={`text-[15px] leading-[22px] font-semibold ${activeIncluded ? "text-foreground" : "text-primary-foreground"}`}
                >
                  {activeIncluded ? "Remove from photo" : "Add to photo"}
                </Text>
                <Icon
                  as={activeIncluded ? X : Plus}
                  size={15}
                  className={
                    activeIncluded
                      ? "text-foreground"
                      : "text-primary-foreground"
                  }
                />
              </TouchableOpacity>
            )}

            {selectedLines.length > 0 && (
              <View className="mt-3">
                <Text className="text-muted-foreground text-[12px] leading-[16px] uppercase tracking-wider mb-2">
                  On the photo · {selectedLines.length}
                </Text>
                {Object.keys(included)
                  .map(Number)
                  .sort((a, b) => a - b)
                  .map((index) => (
                    <TouchableOpacity
                      key={index}
                      onPress={() => {
                        setIncluded((prev) => {
                          const next = { ...prev };
                          delete next[index];
                          return next;
                        });
                      }}
                      accessibilityLabel={`Remove line ${included[index]}`}
                      className="flex-row items-center gap-2 rounded-md border border-border/60 bg-card px-3 py-2 mb-1.5"
                    >
                      <Text
                        numberOfLines={2}
                        className="flex-1 text-foreground text-[13px] leading-[18px]"
                      >
                        {included[index]}
                      </Text>
                      <Icon as={Check} size={14} className="text-primary" />
                      <Icon
                        as={X}
                        size={14}
                        className="text-muted-foreground"
                      />
                    </TouchableOpacity>
                  ))}
              </View>
            )}
          </>
        )}
      </Section>
    </>
  );
};

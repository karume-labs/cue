import { ChevronDown, ChevronUp } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import type { usePhotoSheetState } from "@/features/player/components/PhotoSheetState";
import { Section, scrim } from "@/features/player/components/PhotoSheetState";
import { BACKGROUND_OPACITIES } from "@/features/settings/components/SubtitlePreferencesSheet";

interface PhotoSheetContentPart2Props {
  state: ReturnType<typeof usePhotoSheetState>;
}

export const PhotoSheetContentPart2 = ({
  state,
}: PhotoSheetContentPart2Props) => {
  const {
    backgroundOpacity,
    color,
    fontSize,
    message,
    position,
    selectedLines,
    setBackgroundOpacity,
    setPosition,
  } = state;
  return (
    <>
      <Section label="Line background">
        <View className="flex-row flex-wrap gap-2">
          {BACKGROUND_OPACITIES.map((item) => {
            const selected = Math.abs(backgroundOpacity - item.value) < 0.01;
            return (
              <TouchableOpacity
                key={item.label}
                onPress={() => setBackgroundOpacity(item.value)}
                accessibilityLabel={`Background ${item.label}`}
                activeOpacity={0.7}
                className={`min-h-9 px-3 justify-center rounded-xs border ${selected ? "bg-primary border-primary" : "bg-card border-border/60"}`}
              >
                <Text
                  className={`text-[13px] leading-[18px] font-semibold ${selected ? "text-primary-foreground" : "text-foreground"}`}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Section>

      {/* Position */}
      <Section label="Subtitle position">
        <View className="flex-row items-center justify-between bg-muted/30 p-3 rounded-md">
          <HelpTouchable
            help={HELP.photoMoveDown}
            onPress={() => setPosition((value) => Math.max(2, value - 5))}
            disabled={position <= 2}
            accessibilityLabel="Move subtitles down"
            className={`size-11 rounded-md border items-center justify-center ${position <= 2 ? "border-border/30 bg-muted/30" : "border-border/60 bg-card"}`}
          >
            <Icon as={ChevronDown} size={18} className="text-foreground" />
          </HelpTouchable>
          <View className="items-center">
            <Text className="text-2xl font-bold text-foreground">
              {position}%
            </Text>
            <Text className="text-muted-foreground text-[13px] leading-[18px]">
              From the bottom
            </Text>
          </View>
          <HelpTouchable
            help={HELP.photoMoveUp}
            onPress={() => setPosition((value) => Math.min(80, value + 5))}
            disabled={position >= 80}
            accessibilityLabel="Move subtitles up"
            className={`size-11 rounded-md border items-center justify-center ${position >= 80 ? "border-border/30 bg-muted/30" : "border-border/60 bg-card"}`}
          >
            <Icon as={ChevronUp} size={18} className="text-foreground" />
          </HelpTouchable>
        </View>
      </Section>

      {/* Preview */}
      <View className="rounded-md border border-border/50 bg-muted/30 p-4 items-center justify-center min-h-20 mb-4">
        {selectedLines.length > 0 ? (
          <Text
            style={{
              fontSize: Math.min(fontSize, 26),
              color,
              fontWeight: "500",
              textAlign: "center",
              backgroundColor: scrim(backgroundOpacity),
              borderRadius: 6,
              overflow: "hidden",
              paddingHorizontal: 8,
              paddingVertical: 4,
            }}
          >
            {selectedLines.join("\n")}
          </Text>
        ) : (
          <Text className="text-muted-foreground text-[13px] leading-[18px]">
            No subtitle lines on the photo
          </Text>
        )}
      </View>

      {message && (
        <Text
          className="text-muted-foreground text-[13px] leading-[18px] mb-3 text-center"
          accessibilityLiveRegion="polite"
        >
          {message}
        </Text>
      )}
    </>
  );
};

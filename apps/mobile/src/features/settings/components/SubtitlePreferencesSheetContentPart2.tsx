import { ChevronDown, ChevronUp } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { HELP } from "@/features/help/catalog";
import type { useSubtitlePreferencesSheetState } from "@/features/settings/components/SubtitlePreferencesSheetState";
import { BACKGROUND_OPACITIES } from "@/features/settings/components/SubtitlePreferencesSheetState";

interface SubtitlePreferencesSheetContentPart2Props {
  state: ReturnType<typeof useSubtitlePreferencesSheetState>;
}

export const SubtitlePreferencesSheetContentPart2 = ({
  state,
}: SubtitlePreferencesSheetContentPart2Props) => {
  const { colors, subtitlePrefs, updateSubtitlePrefs } = state;
  return (
    <>
      <View className="mb-8">
        <Text className="text-[13px] leading-[18px] font-semibold text-muted-foreground uppercase tracking-widest mb-4">
          Background
        </Text>
        <View className="flex-row gap-x-2 gap-y-1 flex-wrap">
          {BACKGROUND_OPACITIES.map((bg) => {
            const selected = subtitlePrefs.backgroundOpacity === bg.value;
            return (
              <TouchableOpacity
                key={bg.label}
                onPress={() =>
                  updateSubtitlePrefs({ backgroundOpacity: bg.value })
                }
                activeOpacity={0.7}
                className={`min-h-9 px-4 justify-center rounded-xs border ${selected ? "bg-primary border-primary" : "bg-card border-border/50"}`}
              >
                <Text
                  className={`text-[15px] leading-[22px] ${selected ? "text-primary-foreground" : "text-foreground"}`}
                >
                  {bg.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Position Section */}
      <View className="mb-8">
        <Text className="text-[13px] leading-[18px] font-semibold text-muted-foreground uppercase tracking-widest mb-4">
          Position
        </Text>
        <View className="flex-row items-center justify-between bg-muted/30 p-4 rounded-md">
          <Button
            help={HELP.prefsMoveDown}
            onPress={() =>
              updateSubtitlePrefs({
                position: Math.max(2, subtitlePrefs.position - 5),
              })
            }
            variant="outline"
            size="icon"
            className="size-12 border-border/50"
            disabled={subtitlePrefs.position <= 2}
            accessibilityLabel="Move subtitles down"
          >
            <ChevronDown size={20} color={colors.foreground} />
          </Button>

          <View className="items-center">
            <Text className="text-2xl font-bold text-foreground">
              {subtitlePrefs.position}%
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              From the bottom
            </Text>
          </View>

          <Button
            help={HELP.prefsMoveUp}
            onPress={() =>
              updateSubtitlePrefs({
                position: Math.min(80, subtitlePrefs.position + 5),
              })
            }
            variant="outline"
            size="icon"
            className="size-12 border-border/50"
            disabled={subtitlePrefs.position >= 80}
            accessibilityLabel="Move subtitles up"
          >
            <ChevronUp size={20} color={colors.foreground} />
          </Button>
        </View>
      </View>
    </>
  );
};

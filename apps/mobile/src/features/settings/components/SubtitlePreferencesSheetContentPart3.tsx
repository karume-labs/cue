import { Minus, Plus } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { HELP } from "@/features/help/catalog";
import type { useSubtitlePreferencesSheetState } from "@/features/settings/components/SubtitlePreferencesSheetState";
import { SUBTITLE_COLORS } from "@/lib/colors";

interface SubtitlePreferencesSheetContentPart3Props {
  state: ReturnType<typeof useSubtitlePreferencesSheetState>;
}

export const SubtitlePreferencesSheetContentPart3 = ({
  state,
}: SubtitlePreferencesSheetContentPart3Props) => {
  const { colors, subtitlePrefs, updateSubtitlePrefs } = state;
  return (
    <>
      <Text className="text-[22px] leading-[28px] font-bold text-foreground mb-6">
        Subtitle Preferences
      </Text>

      {/* Font Size Section */}
      <View className="mb-8">
        <Text className="text-[13px] leading-[18px] font-semibold text-muted-foreground uppercase tracking-widest mb-4">
          Font Size
        </Text>
        <View className="flex-row items-center justify-between bg-muted/30 p-4 rounded-md">
          <Button
            help={HELP.prefsFontDown}
            accessibilityLabel="Smaller subtitle"
            onPress={() =>
              updateSubtitlePrefs({
                fontSize: Math.max(12, subtitlePrefs.fontSize - 1),
              })
            }
            variant="outline"
            size="icon"
            className="size-12 border-border/50"
          >
            {/* Minus/Plus from lucide-react-native require a raw color prop */}
            <Minus size={20} color={colors.foreground} />
          </Button>

          <View className="items-center">
            <Text className="text-2xl font-bold text-foreground">
              {subtitlePrefs.fontSize}px
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              Adjust for readability
            </Text>
          </View>

          <Button
            help={HELP.prefsFontUp}
            onPress={() =>
              updateSubtitlePrefs({
                fontSize: Math.min(48, subtitlePrefs.fontSize + 1),
              })
            }
            variant="outline"
            size="icon"
            className="size-12 border-border/50"
          >
            <Plus size={20} color={colors.foreground} />
          </Button>
        </View>
      </View>

      {/* Color Section */}
      <View className="mb-8">
        <Text className="text-[13px] leading-[18px] font-semibold text-muted-foreground uppercase tracking-widest mb-4">
          Subtitle Color
        </Text>
        <View className="flex-row gap-4 flex-wrap">
          {SUBTITLE_COLORS.map((color) => (
            <TouchableOpacity
              key={color.hex}
              onPress={() => updateSubtitlePrefs({ color: color.hex })}
              activeOpacity={0.7}
              className={`p-1 rounded-md border-2 ${subtitlePrefs.color === color.hex ? "border-primary" : "border-transparent"}`}
            >
              <View
                style={{ backgroundColor: color.hex }}
                className="size-12 rounded-md shadow-sm"
              />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </>
  );
};

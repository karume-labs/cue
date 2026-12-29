import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { Camera, Minus, Plus, X } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { PhotoSheetContentPart2 } from "@/features/player/components/PhotoSheetContentPart2";
import { PhotoSheetContentPart4 } from "@/features/player/components/PhotoSheetContentPart4";
import type { usePhotoSheetState } from "@/features/player/components/PhotoSheetState";
import { Section } from "@/features/player/components/PhotoSheetState";
import { SUBTITLE_COLORS } from "@/lib/colors";

interface PhotoSheetContentPart5Props {
  state: ReturnType<typeof usePhotoSheetState>;
}

export const PhotoSheetContentPart5 = ({
  state,
}: PhotoSheetContentPart5Props) => {
  const { color, fontSize, setColor, setFontSize, sheetRef } = state;
  return (
    <BottomSheetScrollView
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingBottom: 16,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="flex-row items-center justify-between mb-1">
        <View className="flex-row items-center gap-2">
          <Icon as={Camera} size={18} className="text-foreground" />
          <Text className="text-[22px] leading-[28px] font-bold text-foreground">
            Photo
          </Text>
        </View>
        <HelpTouchable
          onPress={() => {
            sheetRef.current?.dismiss();
          }}
          help={HELP.photoClose}
          accessibilityRole="button"
          accessibilityLabel="Close the photo editor"
          className="size-9 items-center justify-center rounded-xs bg-muted"
        >
          <Icon as={X} size={16} className="text-foreground" />
        </HelpTouchable>
      </View>
      <PhotoSheetContentPart4 state={state} />

      {/* Font size */}
      <Section label="Subtitle size">
        <View className="flex-row items-center justify-between bg-muted/30 p-3 rounded-md">
          <HelpTouchable
            help={HELP.photoSmaller}
            onPress={() => setFontSize((value) => Math.max(12, value - 2))}
            disabled={fontSize <= 12}
            accessibilityLabel="Smaller subtitle"
            className={`size-11 rounded-md border items-center justify-center ${fontSize <= 12 ? "border-border/30 bg-muted/30" : "border-border/60 bg-card"}`}
          >
            <Icon as={Minus} size={18} className="text-foreground" />
          </HelpTouchable>
          <Text className="text-2xl font-bold text-foreground">
            {fontSize}px
          </Text>
          <HelpTouchable
            help={HELP.photoBigger}
            onPress={() => setFontSize((value) => Math.min(48, value + 2))}
            disabled={fontSize >= 48}
            accessibilityLabel="Bigger subtitle"
            className={`size-11 rounded-md border items-center justify-center ${fontSize >= 48 ? "border-border/30 bg-muted/30" : "border-border/60 bg-card"}`}
          >
            <Icon as={Plus} size={18} className="text-foreground" />
          </HelpTouchable>
        </View>
      </Section>

      {/* Colour */}
      <Section label="Subtitle colour">
        <View className="flex-row flex-wrap gap-2">
          {SUBTITLE_COLORS.map((item) => {
            const selected = color.toUpperCase() === item.hex.toUpperCase();
            return (
              <TouchableOpacity
                key={item.hex}
                onPress={() => setColor(item.hex)}
                accessibilityLabel={`Subtitle colour ${item.name}`}
                activeOpacity={0.7}
                className={`min-h-9 flex-row items-center gap-2 rounded-xs border px-3 ${selected ? "border-primary bg-primary/10" : "border-border/60 bg-card"}`}
              >
                <View
                  style={{ backgroundColor: item.hex }}
                  className="size-4 rounded-xs border border-border/50"
                />
                <Text
                  className={`text-[13px] leading-[18px] ${selected ? "text-foreground font-semibold" : "text-muted-foreground"}`}
                >
                  {item.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Section>

      {/* Background */}
      <PhotoSheetContentPart2 state={state} />
    </BottomSheetScrollView>
  );
};

import { Images } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { useCarouselDraft } from "@/features/photo-carousel/use-carousel-draft";

// Shown on the player and in Moments between screenshots, so the carousel can be
// finished or dropped without opening the photo editor again.
export const CarouselBar = () => {
  const { draft, count, finish, discard } = useCarouselDraft();
  if (!draft) return null;
  return (
    <View className="flex-row items-center gap-2 rounded-md border border-primary/40 bg-card px-3 py-2">
      <Icon as={Images} size={16} className="text-primary" />
      <Text
        numberOfLines={1}
        className="flex-1 text-foreground text-[13px] leading-[18px] font-semibold"
      >
        Carousel · {count} {count === 1 ? "photo" : "photos"}
      </Text>
      <HelpTouchable
        help={HELP.carouselDiscard}
        onPress={discard}
        accessibilityRole="button"
        accessibilityLabel="Discard carousel"
        className="h-8 px-2.5 items-center justify-center rounded-xs border border-border/60 bg-muted"
      >
        <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
          Discard
        </Text>
      </HelpTouchable>
      <HelpTouchable
        help={HELP.carouselFinish}
        onPress={finish}
        accessibilityRole="button"
        accessibilityLabel="Finish carousel"
        className="h-8 px-3 items-center justify-center rounded-xs bg-primary"
      >
        <Text className="text-primary-foreground text-[13px] leading-[18px] font-bold">
          Finish
        </Text>
      </HelpTouchable>
    </View>
  );
};

import { Images, X } from "lucide-react-native";
import { Image, ScrollView, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { photoUri } from "@/features/moments/moment-photo-uris";
import { useCarouselDraft } from "@/features/photo-carousel/use-carousel-draft";
import { useCarouselDraftStore } from "@/stores/carousel-draft-store";

// The shots already in the carousel, shown above the photo editor footer so
// another screenshot can be added, removed, finished or discarded right there.
export const CarouselTray = () => {
  const { draft, count, finish, discard } = useCarouselDraft();
  if (!draft) return null;
  return (
    <View className="border-t border-border/40 px-5 pt-3 gap-2">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2 flex-1">
          <Icon as={Images} size={16} className="text-primary" />
          <Text
            numberOfLines={1}
            className="text-white text-[13px] leading-[18px] font-semibold"
          >
            Carousel · {count} {count === 1 ? "photo" : "photos"}
          </Text>
        </View>
        <HelpTouchable
          help={HELP.carouselDiscard}
          onPress={discard}
          accessibilityRole="button"
          accessibilityLabel="Discard carousel"
          className="h-8 px-3 items-center justify-center rounded-xs border border-border/60 bg-muted"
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
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {draft.shots.map((shot, index) => (
          <View key={shot.path} className="size-14">
            <Image
              source={{ uri: photoUri(shot.path) }}
              className="size-14 rounded-xs bg-muted"
              resizeMode="cover"
            />
            <TouchableOpacity
              onPress={() => useCarouselDraftStore.getState().removeShot(index)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Remove carousel photo ${index + 1}`}
              className="absolute -top-1 -right-1 size-5 items-center justify-center rounded-md bg-background border border-border/60"
            >
              <Icon as={X} size={11} className="text-foreground" />
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

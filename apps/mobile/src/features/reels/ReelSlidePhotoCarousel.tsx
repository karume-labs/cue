import { Heart } from "lucide-react-native";
import { Animated, FlatList, Image, Pressable, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { useReelSlideState } from "@/features/reels/use-reel-slide-state";
import { FOREGROUND } from "@/lib/colors";

interface ReelSlidePhotoCarouselProps {
  state: ReturnType<typeof useReelSlideState>;
}

export const ReelSlidePhotoCarousel = ({
  state,
}: ReelSlidePhotoCarouselProps) => {
  const {
    handlePhotoScrollEnd,
    handlePress,
    heartAnim,
    height,
    photoDotsTop,
    photoIndex,
    photoUris,
    photoWidth,
  } = state;
  return (
    <View className="flex-1 items-center justify-center">
      <FlatList
        data={photoUris}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(uri, index) => `${index}-${uri}`}
        getItemLayout={(_, index) => ({
          length: photoWidth,
          offset: photoWidth * index,
          index,
        })}
        style={{ width: photoWidth, height }}
        renderItem={({ item }) => (
          <Pressable
            onPress={handlePress}
            accessibilityRole="button"
            accessibilityLabel="Double tap to like this photo"
            style={{ width: photoWidth, height }}
            className="items-center justify-center"
          >
            <Image
              source={{ uri: item }}
              resizeMode="contain"
              style={{ width: "100%", height: "100%" }}
            />
          </Pressable>
        )}
        onMomentumScrollEnd={handlePhotoScrollEnd}
        initialNumToRender={1}
        windowSize={3}
      />

      <View
        pointerEvents="none"
        className="absolute left-0 right-0 items-center"
        style={{ top: photoDotsTop }}
      >
        <View
          className="flex-row items-center rounded-md bg-black/55 px-3 py-1"
          style={{ gap: 5 }}
        >
          <Text className="text-[13px] leading-[18px] font-semibold text-white">
            {photoIndex + 1} / {photoUris.length}
          </Text>
          <Text className="text-[12px] leading-[16px] text-white/70">
            Swipe
          </Text>
        </View>
      </View>

      <Animated.View
        pointerEvents="none"
        style={{
          opacity: heartAnim,
          transform: [
            {
              scale: heartAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.5, 1],
              }),
            },
          ],
        }}
      >
        <Icon as={Heart} size={96} className="text-white" fill={FOREGROUND} />
      </Animated.View>
    </View>
  );
};

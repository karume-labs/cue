import { Heart, Play } from "lucide-react-native";
import { Animated, Image, Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { ReelGestureLayer } from "@/features/reels/ReelGestureLayer";
import { ReelSlidePhotoCarousel } from "@/features/reels/ReelSlidePhotoCarousel";
import { ReelVideo } from "@/features/reels/ReelVideo";
import type { useReelSlideState } from "@/features/reels/use-reel-slide-state";
import { FOREGROUND } from "@/lib/colors";

interface ReelSlideContentPart3Props {
  state: ReturnType<typeof useReelSlideState>;
}

export const ReelSlideContentPart3 = ({
  state,
}: ReelSlideContentPart3Props) => {
  const {
    active,
    ended,
    entry,
    error,
    handlePress,
    handleTogglePlay,
    heartAnim,
    isPhoto,
    loading,
    paused,
    photoUri,
    photoUris,
    seek,
    uri,
  } = state;
  if (isPhoto && photoUris.length > 1) {
    return <ReelSlidePhotoCarousel state={state} />;
  }
  return (
    <View className="flex-1 items-center justify-center">
      {(photoUri ?? entry.poster) && (isPhoto || !uri || loading) && (
        <Image
          source={{
            uri: (isPhoto
              ? (photoUri ?? entry.poster)
              : entry.poster) as string,
          }}
          resizeMode="contain"
          style={StyleSheet.absoluteFill}
        />
      )}
      {!isPhoto && uri && <ReelVideo state={state} uri={uri} />}

      {error && !isPhoto && (
        <View className="px-8">
          <Text className="text-center text-[15px] leading-[22px] text-white/80">
            {error}
          </Text>
        </View>
      )}

      {isPhoto ? (
        <Pressable
          onPress={handlePress}
          accessibilityRole="button"
          accessibilityLabel="Double tap to like this photo"
          className="absolute inset-0 items-center justify-center"
        />
      ) : active ? (
        <ReelGestureLayer seeks={seek} onTogglePlay={handleTogglePlay} />
      ) : null}

      {!isPhoto && active && paused && !ended && (
        <View
          pointerEvents="none"
          className="absolute inset-0 items-center justify-center"
        >
          <View className="size-20 items-center justify-center rounded-full bg-black/55">
            <Icon
              as={Play}
              size={38}
              className="text-white"
              fill={FOREGROUND}
            />
          </View>
        </View>
      )}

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

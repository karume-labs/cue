import { Heart } from "lucide-react-native";
import { Animated, Image, Pressable, StyleSheet, View } from "react-native";
import Video from "react-native-video";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { ReelSlidePhotoCarousel } from "@/features/reels/ReelSlidePhotoCarousel";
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
    duration,
    ended,
    entry,
    error,
    fullLabel,
    handlePress,
    heartAnim,
    isPhoto,
    loading,
    paused,
    photoUri,
    photoUris,
    rangeEnd,
    rangeStart,
    setDuration,
    setEnded,
    setPosition,
    uri,
    videoRef,
  } = state;
  if (isPhoto && photoUris.length > 1) {
    return <ReelSlidePhotoCarousel state={state} />;
  }
  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel="Tap to play or pause, double tap to like"
      className="flex-1 items-center justify-center"
    >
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
      {!isPhoto && uri && (
        <Video
          ref={videoRef}
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          resizeMode="contain"
          paused={!active || paused || ended}
          progressUpdateInterval={250}
          onLoad={(data) => {
            setDuration(data.duration);
            videoRef.current?.seek(rangeStart);
          }}
          onProgress={(data) => {
            if (rangeEnd != null && data.currentTime >= rangeEnd) {
              if (fullLabel) {
                // The moment is done: hold the last frame for the button.
                setPosition(rangeEnd);
                setEnded(true);
              } else {
                videoRef.current?.seek(rangeStart);
              }
              return;
            }
            setPosition(data.currentTime);
          }}
          onEnd={() => {
            if (fullLabel) {
              setEnded(true);
              setPosition(rangeEnd ?? duration);
            } else {
              videoRef.current?.seek(rangeStart);
            }
          }}
        />
      )}

      {error && !isPhoto && (
        <View className="px-8">
          <Text className="text-center text-[15px] leading-[22px] text-white/80">
            {error}
          </Text>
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
    </Pressable>
  );
};

import { LinearGradient } from "expo-linear-gradient";
import { Image, View } from "react-native";
import { MediaHeroContentPart2 } from "@/features/media/components/MediaHeroContentPart2";
import type { useMediaHeroState } from "@/features/media/components/use-media-hero-state";
import { BACKGROUND } from "@/lib/colors";

interface MediaHeroContentProps {
  state: ReturnType<typeof useMediaHeroState>;
}

export const MediaHeroContent = ({ state }: MediaHeroContentProps) => {
  const {
    colors,
    heroHeight,
    heroImageHeight,
    heroImageTop,
    heroUri,
    isLight,
    previewUri,
  } = state;
  return (
    <View style={{ height: heroHeight }}>
      {previewUri ? (
        <Image
          source={{ uri: previewUri }}
          style={{
            position: "absolute",
            top: heroImageTop,
            left: 0,
            right: 0,
            height: heroImageHeight,
          }}
          resizeMode="cover"
        />
      ) : null}
      {heroUri && heroUri !== previewUri ? (
        <Image
          source={{ uri: heroUri }}
          style={{
            position: "absolute",
            top: heroImageTop,
            left: 0,
            right: 0,
            height: heroImageHeight,
          }}
          resizeMode="cover"
          fadeDuration={180}
        />
      ) : null}

      {/* Many TMDB backdrops carry their own title art. The veil keeps that art
          from reading as a second title without hiding the picture. */}
      <View
        className={
          isLight
            ? "absolute left-0 right-0 top-0 bottom-0 bg-black/10"
            : "absolute left-0 right-0 top-0 bottom-0 bg-black/20"
        }
        pointerEvents="none"
      />

      {/* Top scrim so the title and facts read over the art. */}
      <LinearGradient
        colors={
          isLight
            ? [
                `${colors.background}E6`,
                `${colors.background}99`,
                `${colors.background}00`,
              ]
            : [`${BACKGROUND}F2`, `${BACKGROUND}A6`, `${BACKGROUND}00`]
        }
        locations={[0, 0.55, 1]}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 260,
        }}
        pointerEvents="none"
      />

      <LinearGradient
        colors={
          isLight
            ? [
                `${colors.background}00`,
                `${colors.background}00`,
                `${colors.background}CC`,
                colors.background,
              ]
            : [
                `${BACKGROUND}00`,
                `${BACKGROUND}77`,
                `${BACKGROUND}CC`,
                BACKGROUND,
              ]
        }
        locations={isLight ? [0, 0.62, 0.86, 1] : [0, 0.45, 0.78, 1]}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
        }}
        pointerEvents="none"
      />

      {/* Title block at the top, just under the back and action buttons. */}
      <MediaHeroContentPart2 state={state} />
    </View>
  );
};

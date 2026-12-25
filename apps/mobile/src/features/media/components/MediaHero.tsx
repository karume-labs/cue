import { LinearGradient } from "expo-linear-gradient";
import { Dimensions, Image, View } from "react-native";
import { useUniwind } from "uniwind";
import { RatingBadge } from "@/components/core/RatingBadge";
import { Text } from "@/components/ui/text";
import { useThemeColors } from "@/lib/useThemeColors";
import type { Movie } from "@/types/movie";

const { width, height } = Dimensions.get("window");
export const HERO_HEIGHT = height * 0.62;

interface MediaHeroProps {
  movie: Movie;
}

// Backdrop, scrim, and the title/rating/genre block.
// Light theme keeps most of the backdrop: a thin dark veil over the image and a
// fade into the page colour only near the bottom, so the art stays visible and
// the dark title below still reads. The dark theme fades to black as before.
export const MediaHero = ({ movie }: MediaHeroProps) => {
  const { theme } = useUniwind();
  const colors = useThemeColors();
  const isLight = theme === "light";

  const releaseYear = movie.year ? movie.year.toString() : "";
  const runtimeFormatted =
    movie.runtime >= 60
      ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m`
      : movie.runtime > 0
        ? `${movie.runtime}m`
        : movie.mediaType === "tv"
          ? "Series"
          : "";
  const genres = movie.genres || [];
  // The grid already loaded the medium poster, so it shows at once as the
  // base layer. The larger poster draws over it when it finishes loading.
  const previewUri =
    movie.medium_cover_image ||
    movie.small_cover_image ||
    movie.large_cover_image;
  const heroUri = movie.large_cover_image || movie.background_image;

  return (
    <View style={{ height: HERO_HEIGHT }}>
      {previewUri ? (
        <Image
          source={{ uri: previewUri }}
          style={{ width, height: HERO_HEIGHT }}
          resizeMode="cover"
        />
      ) : null}
      {heroUri && heroUri !== previewUri ? (
        <Image
          source={{ uri: heroUri }}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width,
            height: HERO_HEIGHT,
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
            ? "absolute left-0 right-0 top-0 bottom-0 bg-black/20"
            : "absolute left-0 right-0 top-0 bottom-0 bg-black/45"
        }
        pointerEvents="none"
      />

      <LinearGradient
        colors={
          isLight
            ? [
                `${colors.background}00`,
                `${colors.background}1A`,
                `${colors.background}A6`,
                `${colors.background}F2`,
                colors.background,
              ]
            : ["#0A0A0B00", "#0A0A0BAA", "#0A0A0BE6", "#0A0A0B"]
        }
        locations={isLight ? [0, 0.3, 0.55, 0.78, 1] : [0, 0.45, 0.78, 1]}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
        }}
      />

      <View
        className="absolute bottom-0 left-0 right-0 px-5 pb-6"
        style={{ zIndex: 5 }}
      >
        <View className="flex-row items-center gap-2 mb-3">
          <RatingBadge rating={movie.rating} />
          <Text
            className={`text-[13px] leading-[18px] ${isLight ? "text-foreground/70" : "text-white/50"}`}
          >
            {releaseYear}
          </Text>
          <Text
            className={`text-[13px] leading-[18px] ${isLight ? "text-foreground/40" : "text-white/30"}`}
          >
            •
          </Text>
          <Text
            className={`text-[13px] leading-[18px] ${isLight ? "text-foreground/70" : "text-white/50"}`}
          >
            {runtimeFormatted}
          </Text>
        </View>

        <Text
          className={`font-bold mb-3 ${isLight ? "text-foreground" : "text-white"}`}
          style={{ fontSize: 28, lineHeight: 34 }}
        >
          {movie.title}
        </Text>

        <View className="flex-row flex-wrap gap-2">
          {genres.map((genre) => (
            <View
              key={genre}
              className={
                isLight
                  ? "bg-background/80 border border-border rounded-xs px-3 py-1"
                  : "bg-white/10 border border-white/20 rounded-xs px-3 py-1"
              }
            >
              <Text
                className={`text-[13px] leading-[18px] font-medium ${isLight ? "text-foreground" : "text-white"}`}
              >
                {genre}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};

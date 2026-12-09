import { LinearGradient } from "expo-linear-gradient";
import { Dimensions, Image, View } from "react-native";
import { RatingBadge } from "@/components/core/RatingBadge";
import { Text } from "@/components/ui/text";
import type { Movie } from "@/types/movie";

const { width, height } = Dimensions.get("window");
export const HERO_HEIGHT = height * 0.62;

interface MediaHeroProps {
  movie: Movie;
}

// Backdrop, scrim, and the title/rating/genre block.
// The hero stays dark in both themes: the light theme would wash out the
// backdrop, and a background-coloured scrim would lighten the title art inside
// the image instead of hiding it. The text block therefore uses fixed white.
export const MediaHero = ({ movie }: MediaHeroProps) => {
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

  return (
    <View style={{ height: HERO_HEIGHT }}>
      <Image
        source={{ uri: movie.large_cover_image || movie.medium_cover_image }}
        style={{ width, height: HERO_HEIGHT }}
        resizeMode="cover"
      />

      {/* Many TMDB backdrops carry their own title art. A scrim over the whole
          image keeps that art from reading as a second title behind the real
          one, which sits lower on a solid background. */}
      <View
        className="absolute left-0 right-0 top-0 bottom-0 bg-black/60"
        pointerEvents="none"
      />

      <LinearGradient
        colors={["#0A0A0B00", "#0A0A0BAA", "#0A0A0BE6", "#0A0A0B"]}
        locations={[0, 0.45, 0.78, 1]}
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
          <Text className="text-white/50 text-xs">{releaseYear}</Text>
          <Text className="text-white/30 text-xs">•</Text>
          <Text className="text-white/50 text-xs">{runtimeFormatted}</Text>
        </View>

        <Text
          className="text-white font-bold mb-3"
          style={{ fontSize: 28, lineHeight: 34 }}
        >
          {movie.title}
        </Text>

        <View className="flex-row flex-wrap gap-2">
          {genres.map((genre) => (
            <View
              key={genre}
              className="bg-white/10 border border-white/20 rounded-xl px-3 py-1"
            >
              <Text className="text-white text-xs font-medium">{genre}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};

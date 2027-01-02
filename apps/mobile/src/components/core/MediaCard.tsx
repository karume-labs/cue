import { LinearGradient } from "expo-linear-gradient";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { RatingBadge } from "@/components/core/RatingBadge";
import { Text } from "@/components/ui/Text";
import { CueBadge, NewEpisodeBadge } from "@/features/cues/CueBadge";
import { isNewEpisode } from "@/features/cues/new-episode";
import { useCueMenu } from "@/features/cues/use-cue-menu";
import { BACKGROUND } from "@/lib/colors";
import { router } from "@/lib/navigation";
import type { Movie } from "@/types/movie";

export const CARD_WIDTH = 112;

interface MediaCardProps {
  movie: Movie;
  isCue?: boolean;
}

export const MediaCard = ({ movie, isCue }: MediaCardProps) => {
  const openPickMenu = useCueMenu();
  const coverUri = movie.medium_cover_image || movie.small_cover_image;
  return (
    <TouchableOpacity
      onPress={() => router.push(`/media/${movie.mediaType}/${movie.tmdbId}`)}
      onLongPress={() => openPickMenu(movie, Boolean(isCue))}
      delayLongPress={400}
      activeOpacity={0.75}
      style={{ width: CARD_WIDTH }}
      className="mr-3"
    >
      <View className="w-full aspect-2/3 rounded-md overflow-hidden justify-end bg-muted">
        <Image
          source={coverUri ? { uri: coverUri } : undefined}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
        <LinearGradient
          colors={["transparent", `${BACKGROUND}99`, BACKGROUND]}
          locations={[0, 0.55, 1]}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: "55%",
          }}
        />
        {(isCue || isNewEpisode(movie)) && (
          <View className="absolute top-2.5 left-2.5 z-10 flex-row flex-wrap gap-1 max-w-[85%]">
            {isCue && <CueBadge />}
            {isNewEpisode(movie) && <NewEpisodeBadge compact />}
          </View>
        )}
        <View className="px-2 pb-2 gap-0.5">
          <Text
            className="text-white font-semibold text-[13px] leading-[18px]"
            numberOfLines={2}
            style={{
              height: 30,
              textShadowColor: BACKGROUND,
              textShadowRadius: 6,
              textShadowOffset: { width: 0, height: 1 },
            }}
          >
            {movie.title}
          </Text>
          <View className="flex-row items-center gap-2">
            <Text
              numberOfLines={1}
              className="min-w-0 flex-1 text-white/70 text-[13px] leading-[18px] font-medium"
            >
              {movie.year ? movie.year.toString() : ""}
            </Text>
            <RatingBadge rating={movie.rating} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

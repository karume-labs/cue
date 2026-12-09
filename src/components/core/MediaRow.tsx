import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useMemo } from "react";
import {
  FlatList,
  ImageBackground,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { RatingBadge } from "@/components/core/RatingBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import CuePickBadge, { NewEpisodeBadge } from "@/features/curated/CuePickBadge";
import { isNewEpisode } from "@/features/curated/newEpisode";
import { usePickMenu } from "@/features/curated/usePickMenu";
import { BACKGROUND } from "@/lib/colors";
import type { Movie } from "@/types/movie";

interface MediaRowProps {
  title: string;
  movies: Movie[];
  loading?: boolean;
  /** Ids of the titles that are Cue picks, to draw the label. */
  pickIds?: Set<string>;
}

const CARD_WIDTH = 112;
// 2:3 poster, in pixels, so the loading row has the same height as the real one.
const CARD_HEIGHT = Math.round(CARD_WIDTH * 1.5);

const MediaCard = ({ movie, isPick }: { movie: Movie; isPick?: boolean }) => {
  const openPickMenu = usePickMenu();
  const coverUri = movie.medium_cover_image || movie.small_cover_image;
  return (
    <TouchableOpacity
      onPress={() => router.push(`/media/${movie.mediaType}/${movie.tmdbId}`)}
      onLongPress={
        isPick
          ? () => openPickMenu(movie.title, movie.mediaType, movie.tmdbId)
          : undefined
      }
      delayLongPress={400}
      activeOpacity={0.75}
      style={{ width: CARD_WIDTH }}
      className="mr-3"
    >
      <ImageBackground
        source={coverUri ? { uri: coverUri } : undefined}
        className="w-full aspect-2/3 rounded-xl overflow-hidden justify-end bg-muted"
        resizeMode="cover"
      >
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
        {(isPick || isNewEpisode(movie)) && (
          <View className="absolute top-1.5 left-1.5 z-10 flex-row flex-wrap gap-1 max-w-[92%]">
            {isPick && <CuePickBadge compact />}
            {isNewEpisode(movie) && <NewEpisodeBadge compact />}
          </View>
        )}
        <View className="px-2 pb-2 gap-0.5">
          <Text
            className="text-white font-semibold text-xs leading-tight"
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
          <View className="flex-row items-center justify-between">
            <Text className="text-white/70 text-[10px] font-medium">
              {movie.year ? movie.year.toString() : ""}
            </Text>
            <RatingBadge rating={movie.rating} />
          </View>
        </View>
      </ImageBackground>
    </TouchableOpacity>
  );
};

const MediaRow = ({ pickIds, title, movies, loading }: MediaRowProps) => {
  const skeletons = useMemo(() => Array.from({ length: 5 }, (_, i) => i), []);

  return (
    <View className="mb-6">
      <Text variant="headline" className="text-foreground px-4 mb-3">
        {title}
      </Text>
      {loading ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16 }}
        >
          {skeletons.map((id) => (
            <View
              key={id}
              className="mr-3"
              style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
            >
              <View
                className="w-full rounded-xl bg-muted/40 overflow-hidden justify-end p-2 gap-1.5"
                style={{ height: CARD_HEIGHT }}
              >
                <Skeleton className="w-4/5 h-3" />
                <Skeleton className="w-3/5 h-3" />
                <View className="flex-row items-center justify-between pt-0.5">
                  <Skeleton className="w-6 h-2.5" />
                  <Skeleton className="w-9 h-4 rounded-full" />
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      ) : (
        <FlatList
          data={movies}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16 }}
          renderItem={({ item }) => (
            <MediaCard movie={item} isPick={pickIds?.has(item.id)} />
          )}
        />
      )}
    </View>
  );
};

export default MediaRow;

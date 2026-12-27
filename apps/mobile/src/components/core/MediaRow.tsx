import { LinearGradient } from "expo-linear-gradient";
import { ChevronRight } from "lucide-react-native";
import { useMemo } from "react";
import {
  FlatList,
  ImageBackground,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { RatingBadge } from "@/components/core/RatingBadge";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import CueBadge, { NewEpisodeBadge } from "@/features/cues/CueBadge";
import { isNewEpisode } from "@/features/cues/newEpisode";
import { useCueMenu } from "@/features/cues/useCueMenu";
import { BACKGROUND } from "@/lib/colors";
import { router } from "@/lib/navigation";
import type { Movie } from "@/types/movie";

interface MediaRowProps {
  title: string;
  movies: Movie[];
  loading?: boolean;
  /** Ids of the titles that are Cues, to draw the label. */
  cueIds?: Set<string>;
  /** Shows a "See all" link in the header. */
  onSeeAll?: () => void;
}

const CARD_WIDTH = 112;
// 2:3 poster, in pixels, so the loading row has the same height as the real one.
const CARD_HEIGHT = Math.round(CARD_WIDTH * 1.5);

const MediaCard = ({ movie, isCue }: { movie: Movie; isCue?: boolean }) => {
  const openPickMenu = useCueMenu();
  const coverUri = movie.medium_cover_image || movie.small_cover_image;
  return (
    <TouchableOpacity
      onPress={() => router.push(`/media/${movie.mediaType}/${movie.tmdbId}`)}
      onLongPress={
        isCue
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
        className="w-full aspect-2/3 rounded-md overflow-hidden justify-end bg-muted"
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
      </ImageBackground>
    </TouchableOpacity>
  );
};

const MediaRow = ({
  cueIds,
  title,
  movies,
  loading,
  onSeeAll,
}: MediaRowProps) => {
  const skeletons = useMemo(() => Array.from({ length: 5 }, (_, i) => i), []);

  return (
    <View className="mb-6">
      <View className="flex-row items-center justify-between px-4 mb-3">
        <Text variant="headline" className="text-foreground">
          {title}
        </Text>
        {onSeeAll && (
          <TouchableOpacity
            onPress={onSeeAll}
            hitSlop={8}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`See all ${title}`}
            className="flex-row items-center gap-0.5 rounded-md border border-border/60 bg-muted/40 px-3 py-1.5"
          >
            <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
              See more
            </Text>
            <Icon
              as={ChevronRight}
              size={14}
              className="text-muted-foreground"
            />
          </TouchableOpacity>
        )}
      </View>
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
              <Skeleton
                className="w-full rounded-md"
                style={{ height: CARD_HEIGHT }}
              />
              {/* Same bottom block as MediaCard: title lines, year and rating. */}
              <View
                pointerEvents="none"
                className="absolute inset-0 justify-end px-2 pb-2 gap-0.5"
              >
                <View className="gap-1">
                  <View className="h-3 w-4/5 rounded-md bg-background/25" />
                  <View className="h-3 w-3/5 rounded-md bg-background/25" />
                </View>
                <View className="flex-row items-center justify-between">
                  <View className="h-[18px] w-8 rounded-md bg-background/25" />
                  <View className="h-6 w-11 rounded-md bg-background/25" />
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
            <MediaCard movie={item} isCue={cueIds?.has(item.id)} />
          )}
        />
      )}
    </View>
  );
};

export default MediaRow;

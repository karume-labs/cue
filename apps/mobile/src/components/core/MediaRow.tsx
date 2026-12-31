import { useMemo } from "react";
import { FlatList, ScrollView, View } from "react-native";
import { CARD_WIDTH, MediaCard } from "@/components/core/MediaCard";
import { SeeMoreButton } from "@/components/core/SeeMoreButton";
import { Skeleton } from "@/components/ui/Skeleton";
import { Text } from "@/components/ui/Text";
import type { Movie } from "@/types/movie";

interface MediaRowProps {
  title: string;
  movies: Movie[];
  loading?: boolean;
  /** Ids of the titles that are Cues, to draw the label. */
  cueIds?: Set<string>;
  /** Shows a "See more" button in the header. */
  onSeeAll?: () => void;
}

// 2:3 poster, in pixels, so the loading row has the same height as the real one.
const CARD_HEIGHT = Math.round(CARD_WIDTH * 1.5);

export const MediaRow = ({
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
          <SeeMoreButton
            onPress={onSeeAll}
            accessibilityLabel={`See more ${title}`}
          />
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
                {/* Same 30 dp title box as MediaCard: two 13 dp lines. */}
                <View className="h-[30px] justify-center gap-1">
                  <View className="h-[13px] w-4/5 rounded-md bg-foreground/10" />
                  <View className="h-[13px] w-3/5 rounded-md bg-foreground/10" />
                </View>
                <View className="flex-row items-center justify-between">
                  <View className="h-[18px] w-8 rounded-md bg-foreground/10" />
                  {/* RatingBadge: 24 dp tall, rounded-xs, about 56 dp wide. */}
                  <View className="h-6 w-14 rounded-xs bg-foreground/10" />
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

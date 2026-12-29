import { ChevronRight } from "lucide-react-native";
import { useMemo } from "react";
import { FlatList, ScrollView, TouchableOpacity, View } from "react-native";
import { CARD_WIDTH, MediaCard } from "@/components/core/MediaCard";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { Text } from "@/components/ui/Text";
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
                {/* Same 30 dp title box as MediaCard: two 13 dp lines. */}
                <View className="h-[30px] justify-center gap-1">
                  <View className="h-[13px] w-4/5 rounded-md bg-background/25" />
                  <View className="h-[13px] w-3/5 rounded-md bg-background/25" />
                </View>
                <View className="flex-row items-center justify-between">
                  <View className="h-[18px] w-8 rounded-md bg-background/25" />
                  {/* RatingBadge: 24 dp tall, rounded-xs, about 56 dp wide. */}
                  <View className="h-6 w-14 rounded-xs bg-background/25" />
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

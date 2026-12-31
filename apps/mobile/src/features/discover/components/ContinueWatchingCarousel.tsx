import { FlatList, View } from "react-native";
import { MovieCard } from "@/components/core/MovieCard";
import { SeeMoreButton } from "@/components/core/SeeMoreButton";
import { Text } from "@/components/ui/Text";
import { useContinueWatching } from "@/features/discover/hooks/use-continue-watching";
import { router } from "@/lib/navigation";

export const ContinueWatchingCarousel = () => {
  const { movies, resumeTargets, remove } = useContinueWatching();

  if (movies.length === 0) {
    return null;
  }

  return (
    <View className="mb-6">
      <View className="flex-row items-center justify-between px-4 mb-4">
        <Text variant="headline" className="text-foreground">
          Continue Watching
        </Text>
        <SeeMoreButton
          onPress={() => router.push("/continue-watching")}
          accessibilityLabel="See more Continue Watching"
        />
      </View>

      <FlatList
        horizontal
        data={movies}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={{ width: 180 }}>
            <MovieCard
              movie={item}
              resumeTarget={resumeTargets[item.id]}
              showResumeInfo
              onRemove={() => remove(item.id)}
            />
          </View>
        )}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
        style={{ alignSelf: "flex-start" }}
      />
    </View>
  );
};

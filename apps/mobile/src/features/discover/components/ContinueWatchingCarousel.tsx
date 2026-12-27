import { ChevronRight } from "lucide-react-native";
import { FlatList, TouchableOpacity, View } from "react-native";
import MovieCard from "@/components/core/MovieCard";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useContinueWatching } from "@/features/discover/hooks/useContinueWatching";
import { router } from "@/lib/navigation";

const ContinueWatchingCarousel = () => {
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
        <TouchableOpacity
          onPress={() => router.push("/continue-watching")}
          hitSlop={8}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="See more Continue Watching"
          className="flex-row items-center gap-0.5 rounded-md border border-border/60 bg-muted/40 px-3 py-1.5"
        >
          <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
            See more
          </Text>
          <Icon as={ChevronRight} size={14} className="text-muted-foreground" />
        </TouchableOpacity>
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

export default ContinueWatchingCarousel;

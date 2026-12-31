import { FlatList, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { MovieCard } from "@/components/core/MovieCard";
import { BackButton } from "@/components/ui/BackButton";
import { Text } from "@/components/ui/Text";
import { useContinueWatching } from "@/features/discover/hooks/use-continue-watching";
import { useResponsive } from "@/lib/responsive";

// The full Continue Watching list, one scrollable page: every title behind
// the "See more" button on the home and library shelves.
const ContinueWatchingScreen = () => {
  const { movies, resumeTargets, remove } = useContinueWatching();
  const { columns } = useResponsive();
  const insets = useSafeAreaInsets();
  const cellStyle = { width: `${100 / columns}%` } as const;

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={["top", "left", "right"]}>
        <View className="flex-row items-center gap-3 px-4 py-3">
          <BackButton />
          <Text variant="title" className="text-foreground flex-1">
            Continue Watching
          </Text>
        </View>
      </SafeAreaView>

      <FlatList
        data={movies}
        keyExtractor={(item) => item.id.toString()}
        numColumns={columns}
        key={`continue-grid-${columns}`}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={cellStyle} className="p-2">
            <MovieCard
              movie={item}
              resumeTarget={resumeTargets[item.id]}
              showResumeInfo
              onRemove={() => remove(item.id)}
            />
          </View>
        )}
        contentContainerStyle={{
          paddingTop: 8,
          paddingBottom: insets.bottom + 32,
        }}
        ListEmptyComponent={
          <View className="items-center px-8 pt-20">
            <Text className="text-[15px] leading-[22px] text-muted-foreground text-center">
              Nothing in progress right now. Start a title and it shows up here.
            </Text>
          </View>
        }
      />
    </View>
  );
};

export default ContinueWatchingScreen;

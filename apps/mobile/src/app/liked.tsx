import { FlatList, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { MovieCard } from "@/components/core/MovieCard";
import { BackButton } from "@/components/ui/BackButton";
import { Text } from "@/components/ui/Text";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { useResponsive } from "@/lib/responsive";

// The full Liked Shows list: every title behind the "See more" button on the
// Home shelf, newest like first.
const LikedShowsScreen = () => {
  const likedShows = useAppStore((state) => state.likedShows);
  const { columns } = useResponsive();
  const insets = useSafeAreaInsets();
  const cellStyle = { width: `${100 / columns}%` } as const;

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={["top", "left", "right"]}>
        <View className="flex-row items-center gap-3 px-4 py-3">
          <BackButton />
          <Text variant="title" className="text-foreground flex-1">
            Liked Shows
          </Text>
        </View>
      </SafeAreaView>

      <FlatList
        data={likedShows}
        keyExtractor={(item) => item.id}
        numColumns={columns}
        key={`liked-grid-${columns}`}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={cellStyle} className="p-2">
            <MovieCard movie={item} />
          </View>
        )}
        contentContainerStyle={{
          paddingTop: 8,
          paddingBottom: insets.bottom + 32,
        }}
        ListEmptyComponent={
          <View className="items-center px-8 pt-20">
            <Text className="text-[15px] leading-[22px] text-muted-foreground text-center">
              No liked shows yet. Tap the heart on a title to see it here.
            </Text>
          </View>
        }
      />
    </View>
  );
};

export default LikedShowsScreen;

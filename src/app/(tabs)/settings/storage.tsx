import { router } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { useMemo, useState } from "react";
import { ScrollView, StatusBar, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { clearTmdbCache, getTmdbCacheBytes } from "@/services/tmdb/cache";
import { curatedBytes, curatedCount } from "@/services/tmdb/curatedCache";
import { preloadCuratedPicks } from "@/services/tmdb/curatedPreload";

const calculateSizeMB = (runtime: number) => runtime * 15;

const StorageScreen = () => {
  const { downloads } = useAppStore();
  const downloadedMovies = Object.values(downloads)
    .filter((d) => d.state === "complete")
    .map((d) => d.movie);

  const movieSizes = useMemo(
    () =>
      downloadedMovies.map((m) => ({
        id: m.id,
        title: m.title,
        sizeMB: calculateSizeMB(m.runtime),
      })),
    [downloadedMovies],
  );

  const totalSizeMB = movieSizes.reduce((acc, curr) => acc + curr.sizeMB, 0);

  const [cacheBytes, setCacheBytes] = useState(() => getTmdbCacheBytes());
  const cacheMB = cacheBytes / (1024 * 1024);
  const [pickBytes, setPickBytes] = useState(() => curatedBytes());
  const pickCount = useState(() => curatedCount())[0];

  return (
    <View className="flex-1 bg-background">
      <StatusBar translucent backgroundColor="transparent" />
      <SafeAreaView edges={["top"]}>
        <View className="flex-row items-center gap-3 px-4 py-3">
          <TouchableOpacity
            onPress={() => router.back()}
            className="size-10 bg-muted/60 items-center justify-center rounded-xl border border-border/10"
          >
            <Icon as={ChevronLeft} size={20} className="text-foreground" />
          </TouchableOpacity>
          <Text variant="title" className="text-foreground">
            Storage
          </Text>
        </View>
      </SafeAreaView>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-sm font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
          TMDB Cache
        </Text>
        <View className="flex-row items-center justify-between p-4 mb-6 bg-card border border-border/50 rounded-xl">
          <View>
            <Text className="text-sm font-semibold text-foreground">
              Cached movie and show info
            </Text>
            <Text className="text-xs text-muted-foreground">
              {cacheMB.toFixed(1)} MB
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              // Keeps `tmdb-cache/curated` and preloads again, so the picks
              // never go slow or empty after a clear (J6).
              clearTmdbCache();
              setCacheBytes(getTmdbCacheBytes());
              setPickBytes(curatedBytes());
              void preloadCuratedPicks("clear cache");
            }}
            className="px-3 py-2 bg-muted rounded-xl"
          >
            <Text className="text-sm font-semibold text-foreground">
              Clear cache
            </Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center justify-between p-4 mb-6 bg-card border border-border/50 rounded-xl">
          <View>
            <Text className="text-sm font-semibold text-foreground">
              Cue picks (protected)
            </Text>
            <Text className="text-xs text-muted-foreground">
              {pickCount} titles · {(pickBytes / 1024).toFixed(0)} KB · never
              cleared
            </Text>
          </View>
        </View>

        <Text className="text-sm font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
          Downloads Breakdown
        </Text>
        <View className="gap-4">
          {movieSizes.map((movie) => (
            <View key={movie.id}>
              <View className="flex-row justify-between mb-1.5">
                <Text
                  className="text-sm text-foreground font-medium flex-1 mr-4"
                  numberOfLines={1}
                >
                  {movie.title}
                </Text>
                <Text className="text-sm text-muted-foreground">
                  {(movie.sizeMB / 1024).toFixed(2)} GB
                </Text>
              </View>
              <View className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <View
                  style={{
                    width: `${totalSizeMB > 0 ? (movie.sizeMB / totalSizeMB) * 100 : 0}%`,
                  }}
                  className="h-full bg-primary/60"
                />
              </View>
            </View>
          ))}
          {movieSizes.length === 0 && (
            <Text className="text-sm text-muted-foreground italic">
              No downloaded movies yet.
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

export default StorageScreen;

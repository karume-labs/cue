import { ChevronLeft } from "lucide-react-native";
import { useMemo, useState } from "react";
import { ScrollView, StatusBar, TouchableOpacity, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { selectCompletedDownloadsSignature } from "@/features/shared/store/selectors";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { router } from "@/lib/navigation";
import { MAX_CONTENT_WIDTH } from "@/lib/responsive";
import {
  clearSubtitleCache,
  getSubtitleCacheBytes,
} from "@/services/subtitles/autoFetch";
import { clearTmdbCache, getTmdbCacheBytes } from "@/services/tmdb/cache";
import { cueCacheBytes, cueCacheCount } from "@/services/tmdb/cueCache";
import { preloadCues } from "@/services/tmdb/cuePreload";

const calculateSizeMB = (runtime: number) => runtime * 15;

const StorageScreen = () => {
  // The last block clears the phone's navigation bar.
  const insets = useSafeAreaInsets();
  const completedSignature = useAppStore(selectCompletedDownloadsSignature);
  const downloadedMovies = useMemo(() => {
    void completedSignature;
    return Object.values(useAppStore.getState().downloads)
      .filter((d) => d.state === "complete")
      .map((d) => d.movie);
  }, [completedSignature]);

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
  const [cueBytes, setCueBytes] = useState(() => cueCacheBytes());
  const cueCount = useState(() => cueCacheCount())[0];
  const [subtitleBytes, setSubtitleBytes] = useState(() =>
    getSubtitleCacheBytes(),
  );

  const refreshSizes = () => {
    setCacheBytes(getTmdbCacheBytes());
    setCueBytes(cueCacheBytes());
    setSubtitleBytes(getSubtitleCacheBytes());
  };

  return (
    <View className="flex-1 bg-background">
      <StatusBar translucent backgroundColor="transparent" />
      <SafeAreaView edges={["top"]}>
        <View className="flex-row items-center gap-3 px-4 py-3">
          <HelpTouchable
            help={HELP.back}
            onPress={() => router.back()}
            className="size-10 bg-muted/60 items-center justify-center rounded-md border border-border/10"
          >
            <Icon as={ChevronLeft} size={20} className="text-foreground" />
          </HelpTouchable>
          <Text variant="title" className="text-foreground">
            Storage
          </Text>
        </View>
      </SafeAreaView>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          width: "100%",
          maxWidth: MAX_CONTENT_WIDTH,
          alignSelf: "center",
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: insets.bottom + 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-end justify-between mb-4">
          <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground uppercase tracking-wider">
            App Cache
          </Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground">
            {((cacheBytes + subtitleBytes) / (1024 * 1024)).toFixed(1)} MB
            clearable
          </Text>
        </View>
        <View className="flex-row items-center justify-between p-4 mb-4 bg-card border border-border/50 rounded-md">
          <View className="flex-1 pr-4">
            <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
              Cached movie and show info
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              {cacheMB.toFixed(1)} MB · posters, lists and details
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              // Keeps `tmdb-cache/cues` and preloads again, so the Cues never
              // go slow or empty after a clear (J6).
              clearTmdbCache();
              refreshSizes();
              void preloadCues("clear cache");
            }}
            className="h-12 px-4 justify-center rounded-md border border-primary/20 bg-primary/10"
          >
            <Text className="text-[15px] leading-[22px] font-semibold text-primary/70">
              Clear
            </Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center justify-between p-4 mb-4 bg-card border border-border/50 rounded-md">
          <View className="flex-1 pr-4">
            <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
              Downloaded subtitles
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              {(subtitleBytes / 1024).toFixed(0)} KB · fetched once, reused
              offline
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              clearSubtitleCache();
              refreshSizes();
            }}
            className="h-12 px-4 justify-center rounded-md border border-primary/20 bg-primary/10"
          >
            <Text className="text-[15px] leading-[22px] font-semibold text-primary/70">
              Clear
            </Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center justify-between p-4 mb-6 bg-card border border-border/50 rounded-md">
          <View>
            <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
              Cues (protected)
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              {cueCount} titles · {(cueBytes / 1024).toFixed(0)} KB · never
              cleared
            </Text>
          </View>
        </View>

        <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
          Downloads Breakdown
        </Text>
        <View className="gap-4">
          {movieSizes.map((movie) => (
            <View key={movie.id}>
              <View className="flex-row justify-between mb-1.5">
                <Text
                  className="text-[15px] leading-[22px] text-foreground font-medium flex-1 mr-4"
                  numberOfLines={1}
                >
                  {movie.title}
                </Text>
                <Text className="text-[15px] leading-[22px] text-muted-foreground">
                  {(movie.sizeMB / 1024).toFixed(2)} GB
                </Text>
              </View>
              <View className="h-1.5 w-full bg-muted rounded-md overflow-hidden">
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
            <Text className="text-[15px] leading-[22px] text-muted-foreground italic">
              No downloaded movies yet.
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

export default StorageScreen;

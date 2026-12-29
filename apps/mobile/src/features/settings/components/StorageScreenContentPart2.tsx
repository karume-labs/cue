import { TouchableOpacity, View } from "react-native";
import { Text } from "@/components/ui/Text";
import type { useStorageScreenState } from "@/features/settings/components/use-storage-screen-state";
import { clearSubtitleCache } from "@/services/subtitles/auto-fetch";
import { clearTmdbCache } from "@/services/tmdb/cache";
import { preloadCues } from "@/services/tmdb/cue-preload";

interface StorageScreenContentPart2Props {
  state: ReturnType<typeof useStorageScreenState>;
}

export const StorageScreenContentPart2 = ({
  state,
}: StorageScreenContentPart2Props) => {
  const {
    cacheBytes,
    cacheMB,
    cueBytes,
    cueCount,
    refreshSizes,
    subtitleBytes,
  } = state;
  return (
    <>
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
    </>
  );
};

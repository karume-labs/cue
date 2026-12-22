import { router } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import {
  Dimensions,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { HERO_HEIGHT } from "@/features/media/components/MediaHero";

// The hero is as wide as the window, so the placeholder takes the same width.
// `w-full` inside a scroll view measured 0 and the block was not drawn.
const { width } = Dimensions.get("window");

const CARD_WIDTH = 112;
const CARD_HEIGHT = 168;

// Same layout as the loaded page: backdrop with rating/year/genre and title
// at its foot, the two primary buttons, the synopsis lines and the horizontal
// "More Like This" row. Only fetched content is replaced by placeholders; the
// back button is real, so the user can leave while the page loads.
export const MediaDetailSkeleton = () => {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-background">
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />

      <TouchableOpacity
        onPress={() => router.back()}
        className="absolute left-4 size-10 bg-background/40 items-center justify-center rounded-xl border border-border/10"
        style={{ top: insets.top + 12, zIndex: 10 }}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <Icon as={ChevronLeft} size={20} className="text-foreground" />
      </TouchableOpacity>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom }}
      >
        <View style={{ width, height: HERO_HEIGHT }}>
          <Skeleton
            className="rounded-none"
            style={{ width, height: HERO_HEIGHT }}
          />
          <View className="absolute bottom-0 left-0 right-0 px-5 pb-6">
            <View className="flex-row items-center gap-2 mb-3">
              <Skeleton className="h-5 w-12 rounded-md" />
              <Skeleton className="h-3 w-10 rounded-md" />
              <Skeleton className="h-3 w-12 rounded-md" />
            </View>
            <Skeleton className="h-8 w-2/3 rounded-md mb-3" />
            <View className="flex-row flex-wrap gap-2">
              <Skeleton className="h-7 w-20 rounded-xs" />
              <Skeleton className="h-7 w-16 rounded-xs" />
              <Skeleton className="h-7 w-24 rounded-xs" />
            </View>
          </View>
        </View>

        <View className="px-5 pt-6 pb-16">
          <View className="flex-row gap-3 mb-8">
            <Skeleton className="h-12 flex-1 rounded-md" />
            <Skeleton className="h-12 flex-1 rounded-md" />
          </View>

          <Skeleton className="h-4 w-24 rounded-md mb-3" />
          <View className="gap-2">
            <Skeleton className="h-3 w-full rounded-md" />
            <Skeleton className="h-3 w-full rounded-md" />
            <Skeleton className="h-3 w-11/12 rounded-md" />
            <Skeleton className="h-3 w-2/3 rounded-md" />
          </View>
        </View>

        <View className="mb-8">
          <View className="px-4 mb-3">
            <Skeleton className="h-5 w-32 rounded-md" />
          </View>
          <View className="flex-row gap-3 px-4">
            {[0, 1, 2].map((i) => (
              <Skeleton
                key={i.toString()}
                className="rounded-xl"
                style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
              />
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

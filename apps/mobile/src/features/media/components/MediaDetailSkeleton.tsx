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

// The first screen of this page is the backdrop, so that is the one thing the
// page fetches and the one thing that gets a placeholder. The title, the
// buttons and the text below arrive with the record and get no fake bars. The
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

      <ScrollView showsVerticalScrollIndicator={false}>
        <Skeleton
          className="rounded-none"
          style={{ width, height: HERO_HEIGHT }}
        />
      </ScrollView>
    </View>
  );
};

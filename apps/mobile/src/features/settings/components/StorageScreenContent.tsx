import { ChevronLeft } from "lucide-react-native";
import { ScrollView, StatusBar, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { StorageScreenContentPart2 } from "@/features/settings/components/StorageScreenContentPart2";
import type { useStorageScreenState } from "@/features/settings/components/use-storage-screen-state";
import { router } from "@/lib/navigation";
import { MAX_CONTENT_WIDTH } from "@/lib/responsive";

interface StorageScreenContentProps {
  state: ReturnType<typeof useStorageScreenState>;
}

export const StorageScreenContent = ({ state }: StorageScreenContentProps) => {
  const { insets, movieSizes, totalSizeMB } = state;
  return (
    <View className="flex-1 bg-background">
      <StatusBar translucent backgroundColor="transparent" />
      <SafeAreaView edges={["top", "left", "right"]}>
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
        <StorageScreenContentPart2 state={state} />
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

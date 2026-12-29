import { ChevronLeft } from "lucide-react-native";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { MovieCard, SkeletonCard } from "@/components/core/MovieCard";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { useCuesScreenState } from "@/features/cues/components/use-cues-screen-state";
import { HOW_IT_WORKS } from "@/features/cues/components/use-cues-screen-state";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { router } from "@/lib/navigation";

interface CuesScreenContentProps {
  state: ReturnType<typeof useCuesScreenState>;
}

export const CuesScreenContent = ({ state }: CuesScreenContentProps) => {
  const {
    cellHeight,
    cellStyle,
    columns,
    cues,
    insets,
    isLoading,
    isOff,
    movies,
  } = state;
  return (
    <View className="flex-1 bg-background">
      <View
        className="flex-row items-center gap-3 px-4"
        style={{ paddingTop: insets.top + 12 }}
      >
        <HelpTouchable
          help={HELP.back}
          onPress={() => router.back()}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Back"
          className="size-10 items-center justify-center rounded-md bg-muted border border-border/60"
        >
          <Icon as={ChevronLeft} size={20} className="text-foreground" />
        </HelpTouchable>
        <Text variant="title" className="text-foreground">
          Cues
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: insets.bottom + 32,
        }}
      >
        <Text variant="body" className="text-foreground">
          Cues is a shelf I pick myself. These titles sit inside your rows, and
          they are here because I keep coming back to them.
        </Text>
        <Text variant="body" className="text-muted-foreground mt-3">
          The list grows over time. The more you watch, the more the references
          start to make sense.
        </Text>

        <View className="bg-card border border-border/60 rounded-md p-4 mt-6 gap-4">
          {HOW_IT_WORKS.map(({ icon, title, body }) => (
            <View key={title} className="flex-row gap-3">
              <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                <Icon as={icon} size={18} className="text-primary" />
              </View>
              <View className="flex-1">
                <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
                  {title}
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground mt-0.5">
                  {body}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {isOff && (
          <View className="bg-primary/10 border border-primary/30 rounded-md p-4 mt-4">
            <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
              Cues are off
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground mt-1">
              They are hidden from your rows. You can switch them back on in
              Settings.
            </Text>
          </View>
        )}

        <TouchableOpacity
          onPress={() => router.push("/settings")}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Open Cues settings"
          className="h-12 rounded-md border border-border/60 bg-muted/50 items-center justify-center mt-4"
        >
          <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
            Cues settings
          </Text>
        </TouchableOpacity>

        {(isLoading || movies.length > 0) && (
          <View className="mt-8">
            <Text variant="headline" className="text-foreground mb-3">
              All Cues
            </Text>
            {isLoading && movies.length === 0 ? (
              <View className="flex-row flex-wrap -mx-2">
                {Array.from({ length: columns * 3 }, (_, i) =>
                  i.toString(),
                ).map((id) => (
                  <View key={`cues-sk-${id}`} style={cellStyle} className="p-2">
                    <SkeletonCard height={cellHeight} />
                  </View>
                ))}
              </View>
            ) : (
              <View className="flex-row flex-wrap -mx-2">
                {movies.map((movie) => (
                  <View key={movie.id} style={cellStyle} className="p-2">
                    <MovieCard movie={movie} isCue={cues.has(movie.id)} />
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

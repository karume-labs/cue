import { StatusBar, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "@/components/ui/BackButton";
import { QuickScrollBar } from "@/components/ui/QuickScrollBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { Text } from "@/components/ui/Text";
import { EpisodeSeasonScreenContentPart2 } from "@/features/media/components/EpisodeSeasonScreenContentPart2";
import type { useEpisodeSeasonScreenState } from "@/features/media/components/use-episode-season-screen-state";

interface EpisodeSeasonScreenContentProps {
  state: ReturnType<typeof useEpisodeSeasonScreenState>;
}

export const EpisodeSeasonScreenContent = ({
  state,
}: EpisodeSeasonScreenContentProps) => {
  const { episodeCount, episodesRef, insets, movie, season } = state;
  return (
    <View style={{ flex: 1 }} className="bg-background">
      <SafeAreaView
        edges={["top", "left", "right"]}
        // A style, not only the class: Uniwind does not style this component, and
        // the list inside an auto-height box measured 0 and drew nothing.
        style={{ flex: 1 }}
        className="bg-background"
      >
        <StatusBar
          barStyle="light-content"
          backgroundColor="transparent"
          translucent
        />

        {/* Header. The title block sets its own height: the subtitle was being
          drawn under the search bar below it. */}
        <View className="flex-row items-center px-4 py-3 gap-3 border-b border-border/40 bg-background">
          <BackButton />
          <View className="flex-1 justify-center">
            {/* The loaded title is 17/24 text. */}
            {movie?.title ? (
              <Text
                className="text-foreground font-bold text-[17px] leading-[24px]"
                numberOfLines={1}
              >
                {movie.title}
              </Text>
            ) : (
              <Skeleton className="h-6 w-32 rounded-md" />
            )}
            <Text
              className="text-muted-foreground text-[13px] leading-[18px]"
              numberOfLines={1}
            >
              Season {season}
            </Text>
          </View>
        </View>

        <EpisodeSeasonScreenContentPart2 state={state} />
      </SafeAreaView>
      <QuickScrollBar
        count={episodeCount}
        labelForIndex={(index) => episodesRef.current?.labelAt(index) ?? ""}
        onScrub={(index, phase) => episodesRef.current?.jumpTo(index, phase)}
        topInset={insets.top + 145}
        bottomInset={insets.bottom + 20}
        rightOffset={insets.right}
      />
    </View>
  );
};

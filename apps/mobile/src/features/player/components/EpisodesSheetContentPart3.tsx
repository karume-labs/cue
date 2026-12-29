import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { Check } from "lucide-react-native";
import { TouchableOpacity } from "react-native";
import Animated from "react-native-reanimated";
import { Icon } from "@/components/ui/Icon";
import { StickyActiveItem } from "@/components/ui/StickyActiveItem";
import { Text } from "@/components/ui/Text";
import { EpisodesSheetContentPart2 } from "@/features/player/components/EpisodesSheetContentPart2";
import type { useEpisodesSheetState } from "@/features/player/components/EpisodesSheetState";

interface EpisodesSheetContentPart3Props {
  state: ReturnType<typeof useEpisodesSheetState>;
}

export const EpisodesSheetContentPart3 = ({
  state,
}: EpisodesSheetContentPart3Props) => {
  const {
    activeSeason,
    scrollY,
    scrubbing,
    seasons,
    setActiveSeason,
    setSearchQuery,
    sheetScrollRef,
    stickySeasons,
    watchedSeasons,
  } = state;
  return (
    <BottomSheetScrollView
      ref={sheetScrollRef}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: 16 }}
      showsVerticalScrollIndicator={false}
      scrollEnabled={!scrubbing}
      onScroll={(event) => {
        scrollY.current = event.nativeEvent.contentOffset.y;
      }}
    >
      <Text variant="headline" className="text-foreground mb-4 px-6">
        Episodes
      </Text>

      <Animated.ScrollView
        ref={stickySeasons.scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        {...stickySeasons.smoothScrollProps}
        className="mb-3"
        contentContainerStyle={{ paddingHorizontal: 24, gap: 8 }}
      >
        {seasons.map((seasonNum) => {
          const selected = seasonNum === activeSeason;
          const watched = watchedSeasons.includes(seasonNum);
          return (
            <StickyActiveItem
              key={seasonNum}
              list={stickySeasons}
              active={selected}
            >
              <TouchableOpacity
                onPress={() => {
                  if (selected) stickySeasons.revealActive();
                  setActiveSeason(seasonNum);
                  setSearchQuery("");
                }}
                accessibilityLabel={`Season ${seasonNum}${watched ? ", watched" : ""}`}
                accessibilityState={selected ? { selected: true } : {}}
                activeOpacity={0.7}
                className={`min-h-9 flex-row items-center gap-1.5 px-4 justify-center rounded-xs border ${
                  selected
                    ? "bg-primary border-primary"
                    : watched
                      ? "bg-transparent border-primary"
                      : "bg-muted border-border"
                }`}
              >
                <Text
                  className={`text-[15px] leading-[22px] font-semibold ${
                    selected
                      ? "text-primary-foreground"
                      : watched
                        ? "text-primary"
                        : "text-muted-foreground"
                  }`}
                >
                  {seasonNum}
                </Text>
                {watched && !selected && (
                  <Icon as={Check} size={13} className="text-primary" />
                )}
              </TouchableOpacity>
            </StickyActiveItem>
          );
        })}
      </Animated.ScrollView>

      <EpisodesSheetContentPart2 state={state} />
    </BottomSheetScrollView>
  );
};

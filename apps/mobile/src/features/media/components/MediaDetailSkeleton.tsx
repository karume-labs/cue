import {
  Bookmark,
  ChevronLeft,
  Download,
  ListFilterIcon,
  Play,
  SearchIcon,
  Share2,
} from "lucide-react-native";
import { Dimensions, ScrollView, StatusBar, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MediaRow from "@/components/core/MediaRow";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { HERO_HEIGHT } from "@/features/media/components/MediaHero";
import { EpisodeRowSkeleton } from "@/features/media/components/SeasonEpisodesSection";
import { router } from "@/lib/navigation";
import type { MediaType } from "@/types/movie";

// The hero is as wide as the window, so the placeholder takes the same width.
// `w-full` inside a scroll view measured 0 and the block was not drawn.
const { width } = Dimensions.get("window");

const SKELETON_CHIPS = [0, 1, 2];
const SKELETON_EPISODES = [0, 1, 2, 3];

// Same layout as the loaded page: backdrop with rating/year/genre and title
// at its foot, the static section labels, the synopsis lines, the TV episode
// block when the title is a series, and the horizontal "More Like This" row.
// Only fetched content is replaced by placeholders; static labels and buttons
// keep their real text so the page does not move when the data arrives.
export const MediaDetailSkeleton = ({
  mediaType = "movie",
}: {
  mediaType?: MediaType;
}) => {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-background">
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />

      <HelpTouchable
        help={HELP.back}
        onPress={() => router.back()}
        className="absolute left-4 size-10 bg-background/40 items-center justify-center rounded-md border border-border/10"
        style={{ top: insets.top + 12, zIndex: 10 }}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <Icon as={ChevronLeft} size={20} className="text-foreground" />
      </HelpTouchable>

      {/* Same slots as the loaded share and bookmark buttons at the top right. */}
      <View
        pointerEvents="none"
        className="absolute right-4 flex-row gap-2"
        style={{ top: insets.top + 12, zIndex: 10 }}
      >
        <View className="size-10 items-center justify-center rounded-md border bg-background/40 border-border/10">
          <Icon as={Share2} size={20} className="text-foreground" />
        </View>
        <View className="size-10 items-center justify-center rounded-md border bg-background/40 border-border/10">
          <Icon as={Bookmark} size={20} className="text-foreground" />
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <View style={{ width, height: HERO_HEIGHT }}>
          <Skeleton
            className="rounded-none"
            style={{ width, height: HERO_HEIGHT }}
          />
          <View className="absolute bottom-0 left-0 right-0 px-5 pb-6">
            <View className="flex-row items-center gap-2 mb-3">
              <Skeleton className="h-6 w-14 rounded-md bg-foreground/20" />
              <Skeleton className="h-[18px] w-10 rounded-md bg-foreground/20" />
              <Skeleton className="h-[18px] w-12 rounded-md bg-foreground/20" />
            </View>
            <Skeleton className="h-[34px] w-2/3 rounded-md mb-3 bg-foreground/20" />
            <View className="flex-row flex-wrap gap-2">
              <Skeleton className="h-7 w-20 rounded-xs bg-foreground/20" />
              <Skeleton className="h-7 w-16 rounded-xs bg-foreground/20" />
              <Skeleton className="h-7 w-24 rounded-xs bg-foreground/20" />
            </View>
          </View>
        </View>

        <View className="px-5 pt-6 pb-16">
          <View className="mb-8">
            <Text variant="headline" className="text-foreground mb-2">
              Synopsis
            </Text>
            <View className="gap-2">
              <Skeleton className="h-4 w-full rounded-md" />
              <Skeleton className="h-4 w-full rounded-md" />
              <Skeleton className="h-4 w-11/12 rounded-md" />
              <Skeleton className="h-4 w-2/3 rounded-md" />
            </View>
          </View>

          {mediaType === "tv" && (
            <View className="mb-8">
              <Text className="text-[17px] leading-[24px] font-bold text-foreground mb-3">
                Seasons
              </Text>
              <View className="flex-row gap-2 mb-3">
                {SKELETON_CHIPS.map((chip) => (
                  <View
                    key={`detail-skeleton-chip-${chip}`}
                    className="rounded-[10px] border border-transparent p-0.5"
                  >
                    <Skeleton className="h-9 w-12 rounded-xs" />
                  </View>
                ))}
              </View>

              <View className="flex-row items-center justify-between mt-4 mb-4">
                <Text className="text-[17px] leading-[24px] font-bold text-foreground">
                  Episodes
                </Text>
                <View className="min-h-9 px-4 justify-center bg-muted border border-border/60 rounded-xs">
                  <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
                    Mark season watched
                  </Text>
                </View>
              </View>

              <View
                pointerEvents="none"
                className="flex-row items-center gap-3 mb-2"
              >
                <View className="flex-1 flex-row gap-3 items-center bg-muted/50 border border-border/60 rounded-xs px-4 h-12">
                  <Icon
                    as={SearchIcon}
                    className="text-muted-foreground/70"
                    size={16}
                  />
                  <Text className="flex-1 text-[15px] leading-[22px] text-muted-foreground/70">
                    Search episodes...
                  </Text>
                </View>
                <View className="bg-card size-12 rounded-md border border-border items-center justify-center">
                  <Icon
                    as={ListFilterIcon}
                    className="text-foreground"
                    size={18}
                  />
                </View>
              </View>

              <View>
                {SKELETON_EPISODES.map((row) => (
                  <EpisodeRowSkeleton key={`detail-skeleton-row-${row}`} />
                ))}
              </View>
            </View>
          )}
        </View>

        <View className="mb-8" pointerEvents="none">
          <MediaRow
            title="More Like This"
            movies={[]}
            loading
            onSeeAll={() => {}}
          />
        </View>
      </ScrollView>
      <View
        className="border-t border-border/40 bg-background px-5 pt-3"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        <View pointerEvents="none" className="flex-row gap-3">
          <View className="h-12 flex-1 flex-row items-center justify-center gap-2 bg-muted rounded-md">
            <Icon as={Download} size={20} className="text-foreground" />
            <Text className="text-foreground font-bold text-[17px] leading-[24px]">
              Download
            </Text>
          </View>
          <View className="h-12 flex-[1.5] flex-row items-center justify-center gap-2 bg-primary rounded-md">
            <Icon
              as={Play}
              size={20}
              className="text-primary-foreground fill-primary-foreground"
            />
            <Text className="text-primary-foreground font-bold text-[17px] leading-[24px]">
              Watch Now
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

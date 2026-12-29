import { ListFilterIcon, SearchIcon } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { Text } from "@/components/ui/Text";
import { EpisodeRowSkeleton } from "@/features/media/components/SeasonEpisodesSection";
import type { useMediaDetailSkeletonState } from "@/features/media/components/use-media-detail-skeleton-state";
import {
  SKELETON_CHIPS,
  SKELETON_EPISODES,
} from "@/features/media/components/use-media-detail-skeleton-state";

interface MediaDetailSkeletonContentPart2Props {
  state: ReturnType<typeof useMediaDetailSkeletonState>;
}

export const MediaDetailSkeletonContentPart2 = ({
  state,
}: MediaDetailSkeletonContentPart2Props) => {
  const { mediaType } = state;
  return (
    <View className="px-5 pt-6 pb-16">
      <View className="mb-8">
        <Text variant="headline" className="text-foreground mb-2">
          Synopsis
        </Text>
        {/* Four 15/22 lines: 4 x 22 dp of text, drawn as 16 dp bars. */}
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
              <Icon as={ListFilterIcon} className="text-foreground" size={18} />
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
  );
};

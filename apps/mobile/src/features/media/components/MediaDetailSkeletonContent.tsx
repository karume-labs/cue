import { Download, Play } from "lucide-react-native";
import { StatusBar, View } from "react-native";
import { MediaRow } from "@/components/core/MediaRow";
import { ResponsivePanes } from "@/components/layout/ResponsivePanes";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { Text } from "@/components/ui/Text";
import { MediaDetailSkeletonContentPart2 } from "@/features/media/components/MediaDetailSkeletonContentPart2";
import { MediaDetailSkeletonContentPart3 } from "@/features/media/components/MediaDetailSkeletonContentPart3";
import type { useMediaDetailSkeletonState } from "@/features/media/components/use-media-detail-skeleton-state";
import { MAX_CONTENT_WIDTH } from "@/lib/responsive";

interface MediaDetailSkeletonContentProps {
  state: ReturnType<typeof useMediaDetailSkeletonState>;
}

export const MediaDetailSkeletonContent = ({
  state,
}: MediaDetailSkeletonContentProps) => {
  const { contentWidth, heroHeight, insets } = state;
  return (
    <View className="flex-1 bg-background">
      <View
        className="flex-1"
        style={{ paddingLeft: insets.left, paddingRight: insets.right }}
      >
        <StatusBar
          translucent
          backgroundColor="transparent"
          barStyle="light-content"
        />

        <MediaDetailSkeletonContentPart3 state={state} />

        <ResponsivePanes
          main={
            <>
              <View style={{ width: contentWidth, height: heroHeight }}>
                <Skeleton
                  className="rounded-none"
                  style={{ width: contentWidth, height: heroHeight }}
                />
                <View
                  className="absolute left-0 right-0 px-5"
                  style={{ top: insets.top + 68 }}
                >
                  {/* RatingBadge (24 dp), year, bullet and runtime on 13/18 text. */}
                  <View className="flex-row items-center gap-2 mb-2">
                    <Skeleton className="h-6 w-14 rounded-xs bg-foreground/20" />
                    <Skeleton className="h-[18px] w-10 rounded-md bg-foreground/20" />
                    <Skeleton className="h-[18px] w-1.5 rounded-md bg-foreground/20" />
                    <Skeleton className="h-[18px] w-12 rounded-md bg-foreground/20" />
                  </View>
                  {/* The title is 28/34 text, one line. */}
                  <Skeleton className="h-[34px] w-2/3 rounded-md mb-3 bg-foreground/20" />
                  {/* Genre chips: py-1 and a border around a 13/18 line, 28 dp. */}
                  <View className="flex-row flex-wrap gap-2">
                    <Skeleton className="h-7 w-20 rounded-xs bg-foreground/20" />
                    <Skeleton className="h-7 w-16 rounded-xs bg-foreground/20" />
                    <Skeleton className="h-7 w-24 rounded-xs bg-foreground/20" />
                  </View>
                </View>
              </View>

              <MediaDetailSkeletonContentPart2 state={state} />
            </>
          }
          side={
            /* The loaded side block starts 24 dp below the main column. */
            <View className="pt-6 mb-8" pointerEvents="none">
              <MediaRow
                title="More Like This"
                movies={[]}
                loading
                onSeeAll={() => {}}
              />
            </View>
          }
        />
        <View
          className="border-t border-border/40 bg-background px-5 pt-3"
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          <View
            pointerEvents="none"
            className="flex-row gap-3 w-full self-center"
            style={{ maxWidth: MAX_CONTENT_WIDTH }}
          >
            <View className="flex-1 flex-row gap-3">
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
      </View>
    </View>
  );
};

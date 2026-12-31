import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { heroHeightFor } from "@/features/media/components/MediaHero";
import type { MediaType } from "@/types/movie";

export const SKELETON_CHIPS = [0, 1, 2];

export const SKELETON_EPISODES = [0, 1, 2, 3];

// Same layout as the loaded page: backdrop with rating/year/genre and title
// at its foot, the static section labels, the synopsis lines, the TV episode
// block when the title is a series, and the horizontal "More Like This" row.
// Only fetched content is replaced by placeholders; static labels and buttons
// keep their real text so the page does not move when the data arrives. Every
// placeholder copies the size of the real control it stands for.
export interface MediaDetailSkeletonProps {
  mediaType?: MediaType;
}

export const useMediaDetailSkeletonState = ({
  mediaType = "movie",
}: MediaDetailSkeletonProps) => {
  const insets = useSafeAreaInsets();
  // The hero is as wide as the padded page, so the placeholder takes the same
  // width. `w-full` inside a scroll view measured 0 and the block was not drawn.
  const { width, height } = useWindowDimensions();
  const contentWidth = width - insets.left - insets.right;
  const heroImageTop = insets.top + 16;
  const heroHeight =
    Math.max(heroHeightFor(height), insets.top + 68 + 148) + heroImageTop;
  return { contentWidth, heroHeight, insets, mediaType };
};

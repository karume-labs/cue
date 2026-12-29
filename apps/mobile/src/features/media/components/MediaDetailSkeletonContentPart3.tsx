import { Bookmark, ChevronLeft, Heart, Share2 } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import type { useMediaDetailSkeletonState } from "@/features/media/components/use-media-detail-skeleton-state";
import { router } from "@/lib/navigation";

interface MediaDetailSkeletonContentPart3Props {
  state: ReturnType<typeof useMediaDetailSkeletonState>;
}

export const MediaDetailSkeletonContentPart3 = ({
  state,
}: MediaDetailSkeletonContentPart3Props) => {
  const { insets } = state;
  return (
    <>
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

      {/* Same slots as the loaded share, bookmark and like buttons. */}
      <View
        pointerEvents="none"
        className="absolute right-4 flex-row items-center gap-2"
        style={{ top: insets.top + 12, zIndex: 10 }}
      >
        <View className="size-10 items-center justify-center rounded-md border bg-background/40 border-border/10">
          <Icon as={Share2} size={20} className="text-foreground" />
        </View>
        <View className="flex-row items-center gap-2">
          <View className="size-10 items-center justify-center rounded-md border bg-background/40 border-border/10">
            <Icon as={Bookmark} size={20} className="text-foreground" />
          </View>
          <View className="size-10 items-center justify-center rounded-md border bg-background/40 border-border/10">
            <Icon as={Heart} size={20} className="text-foreground" />
          </View>
        </View>
      </View>
    </>
  );
};

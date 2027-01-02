import {
  Bookmark,
  Download,
  Heart,
  Maximize,
  Share2,
} from "lucide-react-native";
import { ActivityIndicator, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { ReelSlideContentPart2 } from "@/features/reels/ReelSlideContentPart2";
import { ReelSlideContentPart3 } from "@/features/reels/ReelSlideContentPart3";
import type { useReelSlideState } from "@/features/reels/use-reel-slide-state";
import { PRIMARY } from "@/lib/colors";

interface ReelSlideContentProps {
  state: ReturnType<typeof useReelSlideState>;
}

export const ReelSlideContent = ({ state }: ReelSlideContentProps) => {
  const {
    bottomOffset,
    entry,
    handleSave,
    handleShare,
    height,
    isPhoto,
    onLike,
    onOpenCollections,
    onOpenPlayer,
    onPeep,
    photoIndex,
    saved,
    saving,
  } = state;
  return (
    <View style={{ height }} className="bg-black">
      <ReelSlideContentPart3 state={state} />

      {/* The end of the moment: a call to action to watch the whole title. */}
      <ReelSlideContentPart2 state={state} />

      <View
        className="absolute right-3 items-center"
        style={{ bottom: bottomOffset, gap: 18 }}
      >
        {entry.shareUrl ? (
          <HelpTouchable
            help={HELP.reelShare}
            onPress={handleShare}
            accessibilityRole="button"
            accessibilityLabel="Share this moment"
            className="size-11 items-center justify-center rounded-md bg-black/50"
          >
            <Icon as={Share2} size={20} className="text-white" />
          </HelpTouchable>
        ) : null}
        {isPhoto && (
          <HelpTouchable
            help={HELP.reelPeep}
            onPress={() => onPeep(entry, photoIndex)}
            accessibilityRole="button"
            accessibilityLabel="View photo full screen"
            className="size-11 items-center justify-center rounded-md bg-black/50"
          >
            <Icon as={Maximize} size={20} className="text-white" />
          </HelpTouchable>
        )}
        <HelpTouchable
          help={HELP.reelLike(entry.liked)}
          onPress={() => onLike(entry)}
          accessibilityRole="button"
          accessibilityLabel={
            entry.liked ? "Remove from liked" : "Like this moment"
          }
          accessibilityState={{ selected: entry.liked }}
          className="size-11 items-center justify-center rounded-md bg-black/50"
        >
          <Icon
            as={Heart}
            size={22}
            className={entry.liked ? "text-primary" : "text-white"}
            fill={entry.liked ? PRIMARY : "transparent"}
          />
        </HelpTouchable>
        <HelpTouchable
          help={HELP.reelBookmark(Boolean(entry.categoryId))}
          onPress={() => onOpenCollections(entry)}
          accessibilityRole="button"
          accessibilityLabel={
            entry.categoryId ? "Change collection" : "Bookmark in a collection"
          }
          accessibilityState={{ selected: Boolean(entry.categoryId) }}
          className="size-11 items-center justify-center rounded-md bg-black/50"
        >
          <Icon
            as={Bookmark}
            size={20}
            className={entry.categoryId ? "text-primary" : "text-white"}
            fill={entry.categoryId ? PRIMARY : "transparent"}
          />
        </HelpTouchable>
        {!isPhoto && (
          <HelpTouchable
            help={HELP.reelSave(saved)}
            onPress={handleSave}
            disabled={saving || saved}
            accessibilityRole="button"
            accessibilityLabel={saved ? "Moment saved" : "Save the moment"}
            className="size-11 items-center justify-center rounded-md bg-black/50"
          >
            {saving ? (
              <ActivityIndicator size="small" color={PRIMARY} />
            ) : (
              <Icon as={Download} size={20} className="text-white" />
            )}
          </HelpTouchable>
        )}
        {!isPhoto && (
          <HelpTouchable
            help={HELP.reelOpenPlayer}
            onPress={() => onOpenPlayer(entry)}
            accessibilityRole="button"
            accessibilityLabel="Open in the player"
            className="size-11 items-center justify-center rounded-md bg-black/50"
          >
            <Icon as={Maximize} size={20} className="text-white" />
          </HelpTouchable>
        )}
      </View>
    </View>
  );
};

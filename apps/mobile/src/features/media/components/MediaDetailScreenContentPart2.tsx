import { Bookmark, ChevronLeft, Heart, Share2 } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { MediaFocusButton } from "@/features/media/components/MediaFocusButton";
import type { useMediaDetailViewState } from "@/features/media/components/use-media-detail-view-state";
import { router } from "@/lib/navigation";
import { mediaPath, shareMedia, shareMetaForMovie } from "@/lib/share";

interface MediaDetailScreenContentPart2Props {
  state: ReturnType<typeof useMediaDetailViewState> & {
    movie: NonNullable<ReturnType<typeof useMediaDetailViewState>["movie"]>;
  };
}

export const MediaDetailScreenContentPart2 = ({
  state,
}: MediaDetailScreenContentPart2Props) => {
  const {
    handleToggleBookmark,
    handleToggleLiked,
    insets,
    movie,
    topScrolled,
    isBookmarked,
    isLiked,
    setFocusMode,
  } = state;
  const iconTone = topScrolled ? "text-foreground" : "text-white";
  return (
    <>
      <HelpTouchable
        help={HELP.back}
        onPress={() => router.back()}
        className={`absolute left-4 size-10 items-center justify-center rounded-md border ${topScrolled ? "bg-background border-border/40" : "bg-black/45 border-white/15"}`}
        style={{
          top: insets.top + 12,
          zIndex: 10,
          elevation: topScrolled ? 12 : 0,
        }}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Back"
      >
        <Icon as={ChevronLeft} size={20} className={iconTone} />
      </HelpTouchable>

      <View
        className="absolute right-4 flex-row items-center gap-2"
        pointerEvents={topScrolled ? "none" : "auto"}
        style={{
          top: insets.top + 12,
          zIndex: 10,
          opacity: topScrolled ? 0 : 1,
        }}
      >
        <HelpTouchable
          help={HELP.detailShare}
          onPress={() =>
            void shareMedia({
              title: movie.title,
              path: mediaPath(
                movie.mediaType,
                movie.tmdbId,
                undefined,
                undefined,
                movie.title,
              ),
              note: movie.year ? `${movie.year}` : undefined,
              meta: shareMetaForMovie(movie),
            })
          }
          className="size-10 items-center justify-center rounded-md border bg-black/45 border-white/15"
          hitSlop={8}
          accessibilityLabel={`Share ${movie.title}`}
        >
          <Icon as={Share2} size={20} className="text-white" />
        </HelpTouchable>
        <View className="flex-row items-center gap-2">
          <HelpTouchable
            help={HELP.detailBookmark(isBookmarked)}
            onPress={handleToggleBookmark}
            className={`size-10 items-center justify-center rounded-md border ${isBookmarked ? "bg-primary/25 border-primary/40" : "bg-black/45 border-white/15"}`}
            hitSlop={8}
            accessibilityLabel={
              isBookmarked ? "Remove from library" : "Save to library"
            }
          >
            <Icon
              as={Bookmark}
              size={20}
              className={isBookmarked ? "text-primary fill-primary" : iconTone}
            />
          </HelpTouchable>
          <HelpTouchable
            help={HELP.detailLike(isLiked)}
            onPress={handleToggleLiked}
            className={`size-10 items-center justify-center rounded-md border ${isLiked ? "bg-primary/25 border-primary/40" : "bg-black/45 border-white/15"}`}
            hitSlop={8}
            accessibilityLabel={
              isLiked ? `Unlike ${movie.title}` : `Like ${movie.title}`
            }
          >
            <Icon
              as={Heart}
              size={20}
              className={isLiked ? "text-primary fill-primary" : iconTone}
            />
          </HelpTouchable>
        </View>
        <MediaFocusButton onPress={() => setFocusMode(true)} />
      </View>
    </>
  );
};

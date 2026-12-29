import { Bookmark, ChevronLeft, Heart, Share2 } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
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
  } = state;
  return (
    <>
      <HelpTouchable
        help={HELP.back}
        onPress={() => router.back()}
        className={`absolute left-4 size-10 items-center justify-center rounded-md border border-border/10 ${topScrolled ? "bg-background" : "bg-background/40"}`}
        style={{ top: insets.top + 12, zIndex: 10 }}
        hitSlop={8}
      >
        <Icon as={ChevronLeft} size={20} className="text-foreground" />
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
          className="size-10 items-center justify-center rounded-md border bg-background/40 border-border/10"
          hitSlop={8}
          accessibilityLabel={`Share ${movie.title}`}
        >
          <Icon as={Share2} size={20} className="text-foreground" />
        </HelpTouchable>
        <View className="flex-row items-center gap-2">
          <HelpTouchable
            help={HELP.detailBookmark(isBookmarked)}
            onPress={handleToggleBookmark}
            className={`size-10 items-center justify-center rounded-md border ${isBookmarked ? "bg-primary/20 border-primary/40" : "bg-background/40 border-border/10"}`}
            hitSlop={8}
            accessibilityLabel={
              isBookmarked ? "Remove from library" : "Save to library"
            }
          >
            <Icon
              as={Bookmark}
              size={20}
              className={
                isBookmarked ? "text-primary fill-primary" : "text-foreground"
              }
            />
          </HelpTouchable>
          <HelpTouchable
            help={HELP.detailLike(isLiked)}
            onPress={handleToggleLiked}
            className={`size-10 items-center justify-center rounded-md border ${isLiked ? "bg-primary/20 border-primary/40" : "bg-background/40 border-border/10"}`}
            hitSlop={8}
            accessibilityLabel={
              isLiked ? `Unlike ${movie.title}` : `Like ${movie.title}`
            }
          >
            <Icon
              as={Heart}
              size={20}
              className={
                isLiked ? "text-primary fill-primary" : "text-foreground"
              }
            />
          </HelpTouchable>
        </View>
      </View>
    </>
  );
};

import {
  EllipsisVertical,
  Film,
  Image as ImageIcon,
  Play,
} from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { MomentThumb } from "@/features/moments/components/MomentThumb";
import { episodeLabel } from "@/features/moments/group-by-media";
import { momentPhotosOf } from "@/features/moments/moment-photo-uris";
import { useEpisodeInfo } from "@/features/moments/use-episode-info";
import { formatTime } from "@/lib/format";
import type { Moment } from "@/stores/moments-store";

interface MomentCardProps {
  moment: Moment;
  categoryName?: string;
  onOpen: () => void;
  onMore: () => void;
}

export const MomentCard: React.FC<MomentCardProps> = ({
  moment,
  categoryName,
  onOpen,
  onMore,
}) => {
  const info = useEpisodeInfo(
    moment.mediaType,
    moment.tmdbId,
    moment.season,
    moment.episode,
  );
  const label = episodeLabel(moment.season, moment.episode);
  const isPhoto = moment.kind === "photo";
  const photoCount = isPhoto ? momentPhotosOf(moment).length : 0;
  const isCarousel = photoCount > 1;
  const photoWord = isCarousel ? "Carousel" : "Photo";
  const inGallery = Boolean(moment.galleryUri);
  const hasFile = Boolean(moment.path);
  // A moment without a file is either a moment kept with its note, or a cut that
  // failed after the moment was already saved.
  const status = hasFile
    ? inGallery
      ? isPhoto
        ? `${photoWord} saved to gallery`
        : "Saved to gallery"
      : isPhoto
        ? `${photoWord} saved in app storage`
        : "Saved in app storage"
    : moment.exported
      ? isPhoto
        ? `${photoWord} save failed, moment kept`
        : "Cut failed, moment kept"
      : isPhoto
        ? isCarousel
          ? "Photo carousel"
          : "Photo moment"
        : "Moment saved, no video";
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={
        isPhoto
          ? `Open ${isCarousel ? "carousel" : "photo"} ${moment.title}`
          : `Play moment ${moment.title}`
      }
      className="bg-card border border-border/50 rounded-md p-3 flex-row gap-3"
    >
      <MomentThumb
        frameUri={
          isPhoto && moment.path
            ? moment.path.startsWith("file://")
              ? moment.path
              : `file://${moment.path}`
            : moment.frameUri
        }
        stillUrl={info.stillUrl}
        icon={isPhoto ? ImageIcon : Film}
      />
      <View className="flex-1">
        <Text className="text-primary text-[13px] leading-[18px] font-semibold">
          {label ? `${label} · ` : ""}
          {isPhoto
            ? `${formatTime(moment.startSeconds)} · ${
                isCarousel ? `${photoCount} photos` : "Photo"
              }`
            : `${formatTime(moment.startSeconds)} → ${formatTime(moment.endSeconds)}`}
        </Text>
        {info.name ? (
          <Text
            numberOfLines={1}
            className="text-foreground text-[15px] leading-[22px] mt-1"
          >
            {info.name}
          </Text>
        ) : null}
        {moment.note ? (
          <Text className="text-foreground text-[15px] leading-[22px] mt-1">
            {moment.note}
          </Text>
        ) : null}
        <Text className="text-muted-foreground text-[13px] leading-[18px] mt-1">
          {moment.origin === "shared" ? "From a shared link · " : ""}
          {status}
          {categoryName ? ` · ${categoryName}` : ""} ·{" "}
          {new Date(moment.createdAt).toLocaleDateString()}
        </Text>
      </View>
      {/* The main action sits on the card, so it never needs the sheet. */}
      <View className="justify-start gap-1.5">
        <HelpTouchable
          help={HELP.momentPlay(isPhoto)}
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={isPhoto ? "Open photo" : "Play moment"}
          className="size-10 items-center justify-center rounded-md bg-primary/10"
        >
          <Icon
            as={isPhoto ? ImageIcon : Play}
            size={18}
            className={isPhoto ? "text-primary" : "text-primary fill-primary"}
          />
        </HelpTouchable>
        <HelpTouchable
          help={HELP.momentMore}
          onPress={onMore}
          accessibilityRole="button"
          accessibilityLabel={`More actions for ${moment.title}`}
          className="size-10 items-center justify-center bg-muted rounded-md border border-border/60"
        >
          <Icon
            as={EllipsisVertical}
            size={18}
            className="text-muted-foreground"
          />
        </HelpTouchable>
      </View>
    </TouchableOpacity>
  );
};

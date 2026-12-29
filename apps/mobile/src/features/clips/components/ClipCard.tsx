import {
  EllipsisVertical,
  Film,
  Image as ImageIcon,
  Play,
} from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { MomentThumb } from "@/features/clips/components/MomentThumb";
import { episodeLabel } from "@/features/clips/group-by-media";
import { useEpisodeInfo } from "@/features/clips/use-episode-info";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { formatTime } from "@/lib/format";
import type { Clip } from "@/stores/clips-store";

interface ClipCardProps {
  clip: Clip;
  categoryName?: string;
  onOpen: () => void;
  onMore: () => void;
}

export const ClipCard: React.FC<ClipCardProps> = ({
  clip,
  categoryName,
  onOpen,
  onMore,
}) => {
  const info = useEpisodeInfo(
    clip.mediaType,
    clip.tmdbId,
    clip.season,
    clip.episode,
  );
  const label = episodeLabel(clip.season, clip.episode);
  const isPhoto = clip.kind === "photo";
  const inGallery = Boolean(clip.galleryUri);
  const hasFile = Boolean(clip.path);
  // A clip without a file is either a moment kept with its note, or a cut that
  // failed after the moment was already saved.
  const status = hasFile
    ? inGallery
      ? isPhoto
        ? "Photo saved to gallery"
        : "Saved to gallery"
      : isPhoto
        ? "Photo saved in app storage"
        : "Saved in app storage"
    : clip.exported
      ? isPhoto
        ? "Photo save failed, moment kept"
        : "Cut failed, moment kept"
      : isPhoto
        ? "Photo moment"
        : "Moment saved, no video";
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={
        isPhoto ? `Open photo ${clip.title}` : `Play clip ${clip.title}`
      }
      className="bg-card border border-border/50 rounded-md p-3 flex-row gap-3"
    >
      <MomentThumb
        frameUri={
          isPhoto && clip.path
            ? clip.path.startsWith("file://")
              ? clip.path
              : `file://${clip.path}`
            : clip.frameUri
        }
        stillUrl={info.stillUrl}
        icon={isPhoto ? ImageIcon : Film}
      />
      <View className="flex-1">
        <Text className="text-primary text-[13px] leading-[18px] font-semibold">
          {label ? `${label} · ` : ""}
          {isPhoto
            ? `${formatTime(clip.startSeconds)} · Photo`
            : `${formatTime(clip.startSeconds)} → ${formatTime(clip.endSeconds)}`}
        </Text>
        {info.name ? (
          <Text
            numberOfLines={1}
            className="text-foreground text-[15px] leading-[22px] mt-1"
          >
            {info.name}
          </Text>
        ) : null}
        {clip.note ? (
          <Text className="text-foreground text-[15px] leading-[22px] mt-1">
            {clip.note}
          </Text>
        ) : null}
        <Text className="text-muted-foreground text-[13px] leading-[18px] mt-1">
          {clip.origin === "shared" ? "From a shared link · " : ""}
          {status}
          {categoryName ? ` · ${categoryName}` : ""} ·{" "}
          {new Date(clip.createdAt).toLocaleDateString()}
        </Text>
      </View>
      {/* The main action sits on the card, so it never needs the sheet. */}
      <View className="justify-start gap-1.5">
        <HelpTouchable
          help={HELP.clipPlay(isPhoto)}
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={isPhoto ? "Open photo" : "Play clip"}
          className="size-10 items-center justify-center rounded-md bg-primary/10"
        >
          <Icon
            as={isPhoto ? ImageIcon : Play}
            size={18}
            className={isPhoto ? "text-primary" : "text-primary fill-primary"}
          />
        </HelpTouchable>
        <HelpTouchable
          help={HELP.clipMore}
          onPress={onMore}
          accessibilityRole="button"
          accessibilityLabel={`More actions for ${clip.title}`}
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

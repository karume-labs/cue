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
  const isPhoto = moment.kind === "photo";
  const photoCount = isPhoto ? momentPhotosOf(moment).length : 0;
  const isCarousel = photoCount > 1;
  const hasFile = Boolean(moment.path);
  const showProblem = !hasFile && (!isPhoto || Boolean(moment.exported));
  const rewatchLabel = moment.rewatchCount
    ? `${moment.rewatchCount} ${
        moment.rewatchCount === 1 ? "rewatch" : "rewatches"
      }`
    : null;
  const duration = formatTime(
    Math.max(0, moment.endSeconds - moment.startSeconds),
  ).replace(/^0(?=\d:)/, "");
  const badgeLabel = isPhoto
    ? isCarousel
      ? `${photoCount} photos`
      : "Photo"
    : duration;
  const problemLabel = showProblem
    ? moment.exported
      ? isPhoto
        ? "Photo save failed, moment kept"
        : "Cut failed, moment kept"
      : "Moment saved, no video"
    : null;
  const hasFooter = Boolean(categoryName || rewatchLabel || problemLabel);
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
      className="bg-card rounded-md border border-border/50 p-3 flex-row gap-3"
    >
      <View className="w-36 aspect-video self-start shrink-0">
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
        {/* The main action sits on the thumbnail, so the card opens with one tap. */}
        <View className="absolute inset-0 items-center justify-center">
          <HelpTouchable
            help={HELP.momentPlay(isPhoto)}
            onPress={onOpen}
            accessibilityRole="button"
            accessibilityLabel={isPhoto ? "Open photo" : "Play moment"}
            hitSlop={4}
            className="size-11 items-center justify-center rounded-full border border-background/25 bg-foreground/75"
          >
            <Icon
              as={isPhoto ? ImageIcon : Play}
              size={18}
              className={
                isPhoto ? "text-background" : "text-background fill-background"
              }
            />
          </HelpTouchable>
        </View>
        <View className="absolute bottom-1.5 right-1.5 rounded-xs border border-background/25 bg-foreground/85 px-1.5 py-0.5">
          <Text className="text-background text-[11px] leading-[14px] font-semibold">
            {badgeLabel}
          </Text>
        </View>
      </View>
      <View className="flex-1">
        <View className="flex-row items-start gap-1">
          <Text
            numberOfLines={2}
            className="flex-1 text-foreground text-[16px] leading-[22px] font-bold"
          >
            {moment.title}
          </Text>
          <HelpTouchable
            help={HELP.momentMore}
            onPress={onMore}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`More actions for ${moment.title}`}
            className="size-8 shrink-0 items-center justify-center rounded-xs"
          >
            <Icon
              as={EllipsisVertical}
              size={18}
              className="text-muted-foreground"
            />
          </HelpTouchable>
        </View>
        {moment.note ? (
          <Text
            numberOfLines={3}
            className="mt-1 text-foreground/85 text-[14px] leading-[20px]"
          >
            {moment.note}
          </Text>
        ) : null}
        {hasFooter ? (
          <Text className="mt-1.5 text-muted-foreground text-[12px] leading-[16px]">
            {categoryName ? (
              <Text className="text-primary font-semibold">{categoryName}</Text>
            ) : null}
            {categoryName && (rewatchLabel || problemLabel) ? " · " : ""}
            {rewatchLabel}
            {rewatchLabel && problemLabel ? " · " : ""}
            {problemLabel}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

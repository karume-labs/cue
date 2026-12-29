import { Calendar, Check } from "lucide-react-native";
import { ActivityIndicator, Image, TouchableOpacity, View } from "react-native";
import { RatingBadge } from "@/components/core/RatingBadge";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { useEpisodeRowState } from "@/features/media/components/use-episode-row-state";
import { PRIMARY } from "@/lib/colors";

interface EpisodeRowContentPart2Props {
  state: ReturnType<typeof useEpisodeRowState>;
}

export const EpisodeRowContentPart2 = ({
  state,
}: EpisodeRowContentPart2Props) => {
  const { downloading, episode, loading, notAired, onPlay, watched } = state;
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={notAired ? undefined : onPlay}
      disabled={loading || notAired}
      accessibilityRole="button"
      accessibilityLabel={
        notAired
          ? `Episode ${episode.episodeNumber} has not aired yet`
          : `Play episode ${episode.episodeNumber}`
      }
      className="flex-1 flex-row gap-3"
    >
      <View className="size-24">
        {episode.stillUrl ? (
          <Image
            source={{ uri: episode.stillUrl }}
            className="size-24 rounded-md bg-muted"
            resizeMode="cover"
          />
        ) : (
          <View className="size-24 rounded-md bg-muted items-center justify-center">
            <Text className="text-muted-foreground text-[22px] leading-[28px] font-bold">
              {episode.episodeNumber}
            </Text>
          </View>
        )}
        {/* Episode number on the thumbnail so a long list is easy to scan. */}
        <View className="absolute top-1 left-1 rounded-md bg-black/75 px-1.5 py-0.5">
          <Text className="text-white text-[13px] leading-[18px] font-bold">
            E{episode.episodeNumber}
          </Text>
        </View>
      </View>

      <View className="flex-1">
        <Text className="text-foreground font-bold text-[15px] leading-[22px]">
          {episode.name || `Episode ${episode.episodeNumber}`}
        </Text>
        <View className="flex-row items-center gap-2 mt-1 flex-wrap">
          <RatingBadge rating={episode.rating} />
          {episode.airDate && (
            <View className="flex-row items-center gap-1">
              <Icon as={Calendar} size={11} className="text-muted-foreground" />
              <Text className="text-muted-foreground text-[13px] leading-[18px]">
                {episode.airDate}
              </Text>
            </View>
          )}
          {notAired && (
            <View className="flex-row items-center gap-1">
              <Text className="text-muted-foreground text-[13px] leading-[18px] font-semibold">
                Not aired yet
              </Text>
            </View>
          )}
          {watched && (
            <View
              className="flex-row items-center gap-1"
              accessible
              accessibilityLabel="Watched"
            >
              <Icon as={Check} size={12} className="text-primary" />
              <Text className="text-primary text-[13px] leading-[18px] font-semibold">
                Watched
              </Text>
            </View>
          )}
        </View>
        {episode.overview ? (
          <Text
            className="text-muted-foreground text-[13px] leading-[18px] mt-1"
            numberOfLines={2}
          >
            {episode.overview}
          </Text>
        ) : null}
        {downloading && (
          <View className="flex-row items-center gap-1.5 mt-1">
            <ActivityIndicator size="small" color={PRIMARY} />
            <Text className="text-primary text-[13px] leading-[18px] font-semibold">
              Finding source…
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

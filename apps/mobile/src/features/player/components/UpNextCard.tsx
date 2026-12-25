import { X } from "lucide-react-native";
import type React from "react";
import { Image, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import type { TvEpisode } from "@/types/movie";

interface UpNextCardProps {
  episode: TvEpisode;
  countdown: number | null;
  onDismiss: () => void;
  onPlay: () => void;
}

// Netflix-style "Up Next" card with a countdown to auto-play the next episode.
const UpNextCard: React.FC<UpNextCardProps> = ({
  episode,
  countdown,
  onDismiss,
  onPlay,
}) => {
  return (
    <View className="absolute bottom-24 right-5 z-30" style={{ width: 280 }}>
      <View className="bg-black/80 border border-white/15 rounded-md overflow-hidden">
        <View className="flex-row items-center justify-between px-3 pt-3 pb-2">
          <Text className="text-white/80 text-[13px] leading-[18px] font-semibold uppercase tracking-widest">
            Up next
          </Text>
          <HelpTouchable
            onPress={onDismiss}
            help={HELP.upNextClose}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Close Up Next"
            className="size-7 rounded-md bg-white/10 items-center justify-center"
          >
            <Icon as={X} size={14} className="text-white" />
          </HelpTouchable>
        </View>

        <View className="flex-row gap-3 px-3 pb-3">
          {episode.stillUrl ? (
            <Image
              source={{ uri: episode.stillUrl }}
              className="w-24 h-16 rounded-md bg-white/10"
              resizeMode="cover"
            />
          ) : (
            <View className="w-24 h-16 rounded-md bg-white/10 items-center justify-center">
              <Text className="text-white/60 text-[22px] leading-[28px] font-bold">
                {episode.episodeNumber}
              </Text>
            </View>
          )}
          <View className="flex-1 justify-center">
            <Text
              className="text-white font-bold text-[15px] leading-[22px]"
              numberOfLines={2}
            >
              S{String(episode.seasonNumber).padStart(2, "0")}E
              {String(episode.episodeNumber).padStart(2, "0")} ·{" "}
              {episode.name || `Episode ${episode.episodeNumber}`}
            </Text>
            {countdown != null && (
              <Text className="text-white/60 text-[13px] leading-[18px] mt-1">
                Playing in {countdown}
              </Text>
            )}
          </View>
        </View>

        <TouchableOpacity
          onPress={onPlay}
          activeOpacity={0.8}
          className="h-12 flex-row items-center justify-center gap-2 bg-primary mx-3 mb-3 rounded-md"
        >
          <Text className="text-primary-foreground font-bold text-[15px] leading-[22px]">
            Play
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default UpNextCard;

import { Check, Download, Heart, Maximize, Share2 } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  Pressable,
  Share,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Video, { type VideoRef } from "react-native-video";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { saveMomentFile } from "@/features/clips/saveMoment";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { PRIMARY } from "@/lib/colors";
import { formatTime } from "@/lib/format";
import type { ReelEntry } from "./types";
import { useReelSource } from "./useReelSource";

interface ReelSlideProps {
  entry: ReelEntry;
  height: number;
  /** Only the slide on screen plays. */
  active: boolean;
  paused: boolean;
  onTogglePaused: () => void;
  onLike: (entry: ReelEntry) => void;
  onOpenPlayer: (entry: ReelEntry) => void;
}

// One page of the reel: the moment filling the screen, its details at the
// bottom left, and two actions at the bottom right. A tap plays or pauses, and
// a double tap likes the moment the way a short video app does.
const ReelSlide: React.FC<ReelSlideProps> = ({
  entry,
  height,
  active,
  paused,
  onTogglePaused,
  onLike,
  onOpenPlayer,
}) => {
  // The details and the actions stay above the phone's navigation bar.
  const insets = useSafeAreaInsets();
  const bottomOffset = insets.bottom + 16;
  const videoRef = useRef<VideoRef>(null);
  const isPhoto = entry.kind === "photo";
  const photoUri =
    isPhoto && entry.path
      ? entry.path.startsWith("file://")
        ? entry.path
        : `file://${entry.path}`
      : undefined;
  const { uri, error, loading } = useReelSource(
    active && !isPhoto ? entry : null,
  );
  const [position, setPosition] = useState(entry.start);
  const [duration, setDuration] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(Boolean(entry.path));
  const heartAnim = useRef(new Animated.Value(0)).current;
  const lastTapAt = useRef(0);

  const handleSave = useCallback(async () => {
    if (saving || saved) return;
    setSaving(true);
    try {
      await saveMomentFile(entry);
      setSaved(true);
    } catch {
      // The source is gone or the cut failed: the moment stays in Clips.
    } finally {
      setSaving(false);
    }
  }, [entry, saving, saved]);

  const handleShare = useCallback(() => {
    if (!entry.shareUrl) return;
    const message = [entry.title, entry.note?.trim(), entry.shareUrl]
      .filter(Boolean)
      .join("\n");
    Share.share({ title: entry.title, message }).catch(() => {});
  }, [entry]);

  const rangeStart = entry.start;
  const rangeEnd = entry.end;
  const total = rangeEnd != null ? rangeEnd - rangeStart : duration;
  const elapsed = Math.max(0, Math.min(position - rangeStart, total || 0));

  // Start each showing from the moment, not from the beginning of the film.
  useEffect(() => {
    if (active) {
      setPosition(rangeStart);
      videoRef.current?.seek(rangeStart);
    }
  }, [active, rangeStart]);

  const showHeart = useCallback(() => {
    heartAnim.setValue(0);
    Animated.sequence([
      Animated.timing(heartAnim, {
        toValue: 1,
        duration: 140,
        useNativeDriver: true,
      }),
      Animated.delay(260),
      Animated.timing(heartAnim, {
        toValue: 0,
        duration: 260,
        useNativeDriver: true,
      }),
    ]).start();
  }, [heartAnim]);

  // A double tap likes; a single tap waits out the double-tap window and then
  // plays or pauses.
  const handlePress = () => {
    const now = Date.now();
    if (now - lastTapAt.current < 260) {
      lastTapAt.current = 0;
      if (!entry.liked) onLike(entry);
      showHeart();
      return;
    }
    if (isPhoto) return;
    lastTapAt.current = now;
    setTimeout(() => {
      if (lastTapAt.current === now) onTogglePaused();
    }, 260);
  };

  return (
    <View style={{ height }} className="bg-black">
      <Pressable
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel="Tap to play or pause, double tap to like"
        className="flex-1 items-center justify-center"
      >
        {(photoUri ?? entry.poster) && (isPhoto || !uri || loading) && (
          <Image
            source={{
              uri: (isPhoto
                ? (photoUri ?? entry.poster)
                : entry.poster) as string,
            }}
            resizeMode="contain"
            style={StyleSheet.absoluteFill}
          />
        )}
        {!isPhoto && uri && (
          <Video
            ref={videoRef}
            source={{ uri }}
            style={StyleSheet.absoluteFill}
            resizeMode="contain"
            paused={!active || paused}
            progressUpdateInterval={250}
            onLoad={(data) => {
              setDuration(data.duration);
              videoRef.current?.seek(rangeStart);
            }}
            onProgress={(data) => {
              setPosition(data.currentTime);
              // The moment ends and starts again, so the reel loops it.
              if (rangeEnd != null && data.currentTime >= rangeEnd) {
                videoRef.current?.seek(rangeStart);
              }
            }}
            onEnd={() => {
              videoRef.current?.seek(rangeStart);
            }}
          />
        )}

        {error && !isPhoto && (
          <View className="px-8">
            <Text className="text-center text-[15px] leading-[22px] text-white/80">
              {error}
            </Text>
          </View>
        )}

        <Animated.View
          pointerEvents="none"
          style={{
            opacity: heartAnim,
            transform: [
              {
                scale: heartAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.5, 1],
                }),
              },
            ],
          }}
        >
          <Icon as={Heart} size={96} className="text-white" fill="#fff" />
        </Animated.View>
      </Pressable>

      {/* Details: what this moment is, the words saved with it, its category,
          and how long it runs. */}
      <View
        pointerEvents="none"
        className="absolute left-4 right-20"
        style={{ bottom: bottomOffset, gap: 4 }}
      >
        {entry.label && (
          <Text className="text-[13px] leading-[18px] font-semibold text-primary">
            {entry.label}
          </Text>
        )}
        <Text
          numberOfLines={1}
          className="text-[19px] leading-[26px] font-bold text-white"
        >
          {entry.title}
        </Text>
        {entry.note ? (
          <Text
            numberOfLines={2}
            className="text-[14px] leading-[20px] text-white/90"
          >
            {entry.note}
          </Text>
        ) : null}
        <View
          className="flex-row items-center"
          style={{ gap: 6, marginTop: 2 }}
        >
          {entry.categoryName && (
            <View className="rounded-md border border-white/25 bg-black/50 px-2 py-[2px]">
              <Text className="text-[12px] leading-[16px] font-semibold text-white">
                {entry.categoryName}
              </Text>
            </View>
          )}
          <Text className="text-[12px] leading-[16px] font-semibold text-white/80">
            {isPhoto
              ? "Photo"
              : `${formatTime(elapsed)} / ${formatTime(total)}`}
          </Text>
        </View>
        {!isPhoto && (
          <View className="mt-2 h-[3px] rounded-md bg-white/25 overflow-hidden">
            <View
              className="h-full rounded-md bg-primary"
              style={{
                width: `${total > 0 ? Math.min(100, (elapsed / total) * 100) : 0}%`,
              }}
            />
          </View>
        )}
      </View>

      <View
        className="absolute right-3 items-center"
        style={{ bottom: bottomOffset, gap: 18 }}
      >
        {entry.shareUrl ? (
          <HelpTouchable
            help={HELP.reelShare}
            onPress={handleShare}
            accessibilityRole="button"
            accessibilityLabel="Share this clip"
            className="size-11 items-center justify-center rounded-md bg-black/50"
          >
            <Icon as={Share2} size={20} className="text-white" />
          </HelpTouchable>
        ) : null}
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
        {!isPhoto && (
          <HelpTouchable
            help={HELP.reelSave(saved)}
            onPress={handleSave}
            disabled={saving || saved}
            accessibilityRole="button"
            accessibilityLabel={saved ? "Clip saved" : "Save the clip"}
            className="size-11 items-center justify-center rounded-md bg-black/50"
          >
            {saving ? (
              <ActivityIndicator size="small" color={PRIMARY} />
            ) : (
              <Icon
                as={saved ? Check : Download}
                size={20}
                className="text-white"
              />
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

export default ReelSlide;

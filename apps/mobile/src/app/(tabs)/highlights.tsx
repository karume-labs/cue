import { router } from "expo-router";
import { Film, Highlighter, Trash2 } from "lucide-react-native";
import { useMemo, useState } from "react";
import { FlatList, Image, TouchableOpacity, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { CreditLine } from "@/features/credits/components/CreditLine";
import { useCredit } from "@/features/credits/gate";
import {
  episodeLabel,
  groupByMedia,
  type MediaGroup,
} from "@/features/highlights/groupByMedia";
import { useEpisodeInfo } from "@/features/highlights/useEpisodeInfo";
import { tabBarSpace } from "@/lib/constants";
import { formatTime } from "@/lib/format";
import { type Clip, useClipsStore } from "@/stores/clipsStore";
import { type Highlight, useHighlightsStore } from "@/stores/highlightsStore";

// Highlights tab: saved moments (with notes) and the clips the user cut.
// Both lists group their items by media, so everything from one show or film
// sits together, and each card shows a still from inside the marked range.
const HighlightsScreen = () => {
  const [segment, setSegment] = useState<"highlights" | "clips">("highlights");
  const insets = useSafeAreaInsets();
  const highlights = useHighlightsStore((store) => store.highlights);
  const removeHighlight = useHighlightsStore((store) => store.removeHighlight);
  const clips = useClipsStore((store) => store.clips);
  const removeClip = useClipsStore((store) => store.removeClip);
  // An empty Highlights list is a rest moment: nothing is in progress.
  const credit = useCredit("highlights_empty");

  const highlightGroups = useMemo(() => groupByMedia(highlights), [highlights]);
  const clipGroups = useMemo(() => groupByMedia(clips), [clips]);
  // One list at a time; the two kinds differ, so the union is spelled out.
  const groups = (segment === "clips"
    ? clipGroups
    : highlightGroups) as unknown as MediaGroup<Highlight | Clip>[];

  const openHighlight = (item: Highlight) => {
    if (!item.mode) {
      router.push(`/media/${item.mediaType}/${item.tmdbId}`);
      return;
    }
    router.push({
      pathname: "/player/[type]/[id]",
      params: {
        type: item.mediaType,
        id: String(item.tmdbId),
        mode: item.mode,
        magnet: item.magnet ? encodeURIComponent(item.magnet) : undefined,
        hash: item.hash,
        downloadId: item.downloadId,
        fileIndex: item.fileIndex != null ? String(item.fileIndex) : undefined,
        season: item.season != null ? String(item.season) : undefined,
        episode: item.episode != null ? String(item.episode) : undefined,
        startAt: String(Math.floor(item.timeSeconds)),
      },
    });
  };

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={["top"]} className="flex-1">
        <View className="px-5 pt-4 pb-2">
          <Text variant="title" className="text-foreground">
            Highlights
          </Text>
        </View>

        <View className="flex-row gap-2 px-5 pb-3">
          {(
            [
              ["highlights", `Highlights (${highlights.length})`],
              ["clips", `Clips (${clips.length})`],
            ] as const
          ).map(([value, label]) => {
            const active = segment === value;
            return (
              <TouchableOpacity
                key={value}
                onPress={() => setSegment(value)}
                accessibilityState={active ? { selected: true } : {}}
                className={`px-4 min-h-9 rounded-xs border items-center justify-center ${active ? "bg-primary/15 border-primary/40" : "bg-muted/40 border-border/50"}`}
              >
                <Text
                  className={`text-[15px] leading-[22px] font-semibold ${active ? "text-primary" : "text-muted-foreground"}`}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {groups.length === 0 && (
          <EmptyState segment={segment} credit={credit} />
        )}

        <FlatList
          data={groups}
          keyExtractor={(group) => group.mediaId}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: tabBarSpace(insets.bottom),
          }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item: group }) => (
            <View className="mb-6">
              <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                {group.title}
              </Text>
              <View className="gap-2">
                {group.items.map((item) =>
                  segment === "clips" ? (
                    <ClipCard
                      key={item.id}
                      clip={item as Clip}
                      onDelete={() => removeClip(item.id)}
                    />
                  ) : (
                    <HighlightCard
                      key={item.id}
                      highlight={item as Highlight}
                      onOpen={() => openHighlight(item as Highlight)}
                      onDelete={() => removeHighlight(item.id)}
                    />
                  ),
                )}
              </View>
            </View>
          )}
        />
      </SafeAreaView>
    </View>
  );
};

// A still from inside the range. When no frame could be picked (the source is
// gone), the episode still from TMDB stands in, and then a plain badge.
const MomentThumb: React.FC<{
  frameUri?: string;
  stillUrl?: string;
  icon: typeof Film;
}> = ({ frameUri, stillUrl, icon }) => {
  const uri = frameUri ?? stillUrl;
  return (
    <View className="w-28 h-16 rounded-xs overflow-hidden bg-muted items-center justify-center">
      {uri ? (
        <Image source={{ uri }} className="w-full h-full" resizeMode="cover" />
      ) : (
        <Icon as={icon} size={18} className="text-muted-foreground" />
      )}
    </View>
  );
};

const ClipCard: React.FC<{ clip: Clip; onDelete: () => void }> = ({
  clip,
  onDelete,
}) => {
  const info = useEpisodeInfo(
    clip.mediaType,
    clip.tmdbId,
    clip.season,
    clip.episode,
  );
  const label = episodeLabel(clip.season, clip.episode);
  return (
    <View className="bg-card border border-border/50 rounded-xl p-3 flex-row gap-3">
      <MomentThumb
        frameUri={clip.frameUri}
        stillUrl={info.stillUrl}
        icon={Film}
      />
      <View className="flex-1">
        <View className="flex-row items-start justify-between">
          <Text className="text-primary text-[13px] leading-[18px] font-semibold flex-1">
            {label ? `${label} · ` : ""}
            {formatTime(clip.startSeconds)} → {formatTime(clip.endSeconds)}
          </Text>
          <TouchableOpacity
            onPress={onDelete}
            accessibilityLabel="Delete clip"
            className="size-8 items-center justify-center bg-muted rounded-xs"
          >
            <Icon as={Trash2} size={14} className="text-muted-foreground" />
          </TouchableOpacity>
        </View>
        {info.name ? (
          <Text
            numberOfLines={1}
            className="text-foreground text-[15px] leading-[22px] mt-1"
          >
            {info.name}
          </Text>
        ) : null}
        <Text className="text-muted-foreground text-[13px] leading-[18px] mt-1">
          {clip.galleryUri ? "Saved to gallery" : "Saved in app storage"} ·{" "}
          {new Date(clip.createdAt).toLocaleDateString()}
        </Text>
      </View>
    </View>
  );
};

const HighlightCard: React.FC<{
  highlight: Highlight;
  onOpen: () => void;
  onDelete: () => void;
}> = ({ highlight, onOpen, onDelete }) => {
  const info = useEpisodeInfo(
    highlight.mediaType,
    highlight.tmdbId,
    highlight.season,
    highlight.episode,
  );
  const label = episodeLabel(highlight.season, highlight.episode);
  const range =
    highlight.endSeconds != null && highlight.endSeconds > highlight.timeSeconds
      ? `${formatTime(highlight.timeSeconds)} → ${formatTime(highlight.endSeconds)}`
      : formatTime(highlight.timeSeconds);
  return (
    <View className="bg-card border border-border/50 rounded-xl p-3 flex-row gap-3">
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onOpen}
        accessibilityLabel={`Play highlight at ${formatTime(highlight.timeSeconds)}`}
      >
        <MomentThumb
          frameUri={highlight.frameUri}
          stillUrl={info.stillUrl}
          icon={Highlighter}
        />
      </TouchableOpacity>
      <View className="flex-1">
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onOpen}
          accessibilityLabel={`Play highlight at ${formatTime(highlight.timeSeconds)}`}
        >
          <View className="flex-row items-start justify-between">
            <Text className="text-primary text-[13px] leading-[18px] font-semibold flex-1">
              {label ? `${label} · ` : ""}
              {range}
            </Text>
          </View>
          {info.name ? (
            <Text
              numberOfLines={1}
              className="text-foreground text-[15px] leading-[22px] mt-1"
            >
              {info.name}
            </Text>
          ) : null}
          {highlight.note ? (
            <Text className="text-foreground text-[15px] leading-[22px] mt-1">
              {highlight.note}
            </Text>
          ) : (
            <Text className="text-muted-foreground text-[13px] leading-[18px] mt-1 italic">
              No note
            </Text>
          )}
          <Text className="text-muted-foreground text-[13px] leading-[18px] mt-1">
            {new Date(highlight.createdAt).toLocaleDateString()}
          </Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity
        onPress={onDelete}
        accessibilityLabel="Delete highlight"
        className="size-8 self-start items-center justify-center bg-muted rounded-xs"
      >
        <Icon as={Trash2} size={14} className="text-muted-foreground" />
      </TouchableOpacity>
    </View>
  );
};

const EmptyState: React.FC<{
  segment: "highlights" | "clips";
  credit: ReturnType<typeof useCredit>;
}> = ({ segment, credit }) => (
  <View className="items-center pt-16 gap-3 px-6">
    <View className="size-14 rounded-full bg-card border border-border/60 items-center justify-center">
      <Icon
        as={segment === "clips" ? Film : Highlighter}
        size={22}
        className="text-primary"
      />
    </View>
    <Text className="text-foreground font-bold text-[17px] leading-[24px] text-center">
      {segment === "clips" ? "No clips yet" : "No highlights yet"}
    </Text>
    <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
      {segment === "clips"
        ? "In the player, tap the scissors button to start a clip, mark the end, then export. Clips save to your gallery."
        : "Open the player and tap the highlight button to save a moment with a short note."}
    </Text>
    {credit.item && (
      <View className="mt-6 w-full">
        <CreditLine
          item={credit.item}
          onDismiss={credit.dismiss}
          className="py-1"
        />
      </View>
    )}
  </View>
);

export default HighlightsScreen;

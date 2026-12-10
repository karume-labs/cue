import { router } from "expo-router";
import { Film, Highlighter, Trash2 } from "lucide-react-native";
import { useMemo, useState } from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { CreditLine } from "@/features/credits/components/CreditLine";
import { useCredit } from "@/features/credits/gate";
import { tabBarSpace } from "@/lib/constants";
import { formatTime } from "@/lib/format";
import { useClipsStore } from "@/stores/clipsStore";
import { type Highlight, useHighlightsStore } from "@/stores/highlightsStore";

// Highlights tab: saved moments (with notes) and the clips the user cut.
// Two segments keep the bottom bar at four tabs.
const HighlightsScreen = () => {
  const [segment, setSegment] = useState<"highlights" | "clips">("highlights");
  const insets = useSafeAreaInsets();
  const highlights = useHighlightsStore((store) => store.highlights);
  const removeHighlight = useHighlightsStore((store) => store.removeHighlight);
  const clips = useClipsStore((store) => store.clips);
  const removeClip = useClipsStore((store) => store.removeClip);
  // An empty Highlights list is a rest moment: nothing is in progress.
  const credit = useCredit("highlights_empty");

  const groups = useMemo(() => {
    const map = new Map<string, { title: string; items: Highlight[] }>();
    for (const item of highlights) {
      const group = map.get(item.mediaId) ?? { title: item.title, items: [] };
      group.items.push(item);
      map.set(item.mediaId, group);
    }
    for (const group of map.values()) {
      group.items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return [...map.values()];
  }, [highlights]);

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

  const episodeLabel = (season?: number, episode?: number) =>
    season != null && episode != null
      ? `S${String(season).padStart(2, "0")}E${String(episode).padStart(2, "0")}`
      : null;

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
                className={`px-4 h-9 rounded-[8px] border items-center justify-center ${active ? "bg-primary/15 border-primary/40" : "bg-muted/40 border-border/50"}`}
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

        {(segment === "clips" ? clips.length === 0 : groups.length === 0) && (
          <View
            style={{
              paddingTop: 48,
              paddingHorizontal: 32,
              alignItems: "center",
            }}
          >
            <View className="size-14 rounded-full bg-card border border-border/60 items-center justify-center">
              <Icon
                as={segment === "clips" ? Film : Highlighter}
                size={22}
                className="text-primary"
              />
            </View>

            <Text
              style={{
                color: "#F4F4F5",
                fontWeight: "700",
                fontSize: 16,
                textAlign: "center",
                marginTop: 12,
                width: "100%",
              }}
            >
              {segment === "clips" ? "No clips yet" : "No highlights yet"}
            </Text>
            <Text
              style={{
                color: "#A1A1AA",
                fontSize: 13,
                lineHeight: 20,
                textAlign: "center",
                marginTop: 8,
                width: "100%",
              }}
            >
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
        )}

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: tabBarSpace(insets.bottom),
          }}
          showsVerticalScrollIndicator={false}
        >
          {segment === "clips" ? (
            clips.length === 0 ? (
              <View className="items-center pt-16 gap-3 px-6">
                <View className="size-14 rounded-full bg-card border border-border/60 items-center justify-center">
                  <Icon as={Film} size={22} className="text-primary" />
                </View>
                <Text className="text-foreground font-bold text-[17px] leading-[24px] text-center">
                  No clips yet
                </Text>
                <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
                  In the player, tap the scissors button to start a clip, mark
                  the end, then export. Clips save to your gallery.
                </Text>
              </View>
            ) : (
              <View className="gap-2">
                {clips.map((clip) => (
                  <View
                    key={clip.id}
                    className="bg-card border border-border/50 rounded-xl p-4"
                  >
                    <View className="flex-row items-center justify-between">
                      <Text className="text-primary text-[13px] leading-[18px] font-semibold">
                        {episodeLabel(clip.season, clip.episode)
                          ? `${episodeLabel(clip.season, clip.episode)} · `
                          : ""}
                        {formatTime(clip.startSeconds)} →{" "}
                        {formatTime(clip.endSeconds)}
                      </Text>
                      <TouchableOpacity
                        onPress={() => removeClip(clip.id)}
                        accessibilityLabel="Delete clip"
                        className="size-9 items-center justify-center bg-muted rounded-[8px]"
                      >
                        <Icon
                          as={Trash2}
                          size={14}
                          className="text-muted-foreground"
                        />
                      </TouchableOpacity>
                    </View>
                    <Text className="text-foreground text-[15px] leading-[22px] mt-2">
                      {clip.title}
                    </Text>
                    <Text className="text-muted-foreground text-[13px] leading-[18px] mt-1">
                      {clip.galleryUri
                        ? "Saved to gallery"
                        : "Saved in app storage"}{" "}
                      · {new Date(clip.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                ))}
              </View>
            )
          ) : groups.length === 0 ? (
            <View className="items-center pt-16 gap-3 px-6">
              <View className="size-14 rounded-full bg-card border border-border/60 items-center justify-center">
                <Icon as={Highlighter} size={22} className="text-primary" />
              </View>
              <Text className="text-foreground font-bold text-[17px] leading-[24px] text-center">
                No highlights yet
              </Text>
              <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
                Open the player and tap the highlight button to save a moment
                with a short note.
              </Text>
            </View>
          ) : (
            groups.map((group) => (
              <View key={group.title} className="mb-6">
                <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  {group.title}
                </Text>
                <View className="gap-2">
                  {group.items.map((item) => (
                    <View
                      key={item.id}
                      className="bg-card border border-border/50 rounded-xl p-4"
                    >
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => openHighlight(item)}
                        accessibilityLabel={`Play highlight at ${formatTime(item.timeSeconds)}`}
                      >
                        <View className="flex-row items-center justify-between">
                          <Text className="text-primary text-[13px] leading-[18px] font-semibold">
                            {episodeLabel(item.season, item.episode)
                              ? `${episodeLabel(item.season, item.episode)} · `
                              : ""}
                            {item.endSeconds != null &&
                            item.endSeconds > item.timeSeconds
                              ? `${formatTime(item.timeSeconds)} → ${formatTime(item.endSeconds)}`
                              : formatTime(item.timeSeconds)}
                          </Text>
                          <Text className="text-muted-foreground text-[13px] leading-[18px]">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </Text>
                        </View>
                        {item.note ? (
                          <Text className="text-foreground text-[15px] leading-[22px] mt-2">
                            {item.note}
                          </Text>
                        ) : (
                          <Text className="text-muted-foreground text-[13px] leading-[18px] mt-2 italic">
                            No note
                          </Text>
                        )}
                      </TouchableOpacity>

                      <View className="flex-row justify-end gap-2 mt-3">
                        <TouchableOpacity
                          onPress={() => removeHighlight(item.id)}
                          accessibilityLabel="Delete highlight"
                          className="size-9 items-center justify-center bg-muted rounded-[8px]"
                        >
                          <Icon
                            as={Trash2}
                            size={14}
                            className="text-muted-foreground"
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

export default HighlightsScreen;

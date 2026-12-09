import { router } from "expo-router";
import { Highlighter, Trash2 } from "lucide-react-native";
import { useMemo } from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { formatTime } from "@/lib/format";
import { type Highlight, useHighlightsStore } from "@/stores/highlightsStore";

// Highlights tab: every saved moment, grouped by title and episode, newest
// first. Tapping one opens the player at that timestamp; the note can be
// edited in place and the highlight can be deleted.
const HighlightsScreen = () => {
  const highlights = useHighlightsStore((store) => store.highlights);
  const removeHighlight = useHighlightsStore((store) => store.removeHighlight);

  const groups = useMemo(() => {
    const map = new Map<string, { title: string; items: Highlight[] }>();
    for (const item of highlights) {
      const key = item.mediaId;
      const group = map.get(key) ?? { title: item.title, items: [] };
      group.items.push(item);
      map.set(key, group);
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

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={["top"]} className="flex-1">
        <View className="px-5 pt-4 pb-2">
          <Text className="text-2xl font-bold text-foreground">Highlights</Text>
        </View>

        {groups.length === 0 ? (
          <View className="flex-1 items-center justify-center px-10 gap-3">
            <View className="size-14 rounded-full bg-card border border-border/60 items-center justify-center">
              <Icon as={Highlighter} size={22} className="text-primary" />
            </View>
            <Text className="text-foreground font-bold text-base text-center">
              No highlights yet
            </Text>
            <Text className="text-muted-foreground text-sm text-center leading-5">
              Open the player and tap the highlight button to save a moment with
              a short note. It shows up here, grouped by title.
            </Text>
          </View>
        ) : (
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
          >
            {groups.map((group) => (
              <View key={group.title} className="mb-6">
                <Text className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  {group.title}
                </Text>
                <View className="gap-2">
                  {group.items.map((item) => (
                    <View
                      key={item.id}
                      className="bg-card border border-border/50 rounded-md p-4"
                    >
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => openHighlight(item)}
                        accessibilityLabel={`Play highlight at ${formatTime(item.timeSeconds)}`}
                      >
                        <View className="flex-row items-center justify-between">
                          <Text className="text-primary text-xs font-semibold">
                            {item.season != null && item.episode != null
                              ? `S${String(item.season).padStart(2, "0")}E${String(
                                  item.episode,
                                ).padStart(2, "0")} · `
                              : ""}
                            {formatTime(item.timeSeconds)}
                          </Text>
                          <Text className="text-muted-foreground text-[10px]">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </Text>
                        </View>
                        {item.note ? (
                          <Text className="text-foreground text-sm mt-2 leading-5">
                            {item.note}
                          </Text>
                        ) : (
                          <Text className="text-muted-foreground text-xs mt-2 italic">
                            No note
                          </Text>
                        )}
                      </TouchableOpacity>

                      <View className="flex-row justify-end gap-2 mt-3">
                        <TouchableOpacity
                          onPress={() => removeHighlight(item.id)}
                          accessibilityLabel="Delete highlight"
                          className="px-3 py-1.5 bg-muted rounded-md"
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
            ))}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
};

export default HighlightsScreen;

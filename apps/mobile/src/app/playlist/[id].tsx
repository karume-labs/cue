import { useLocalSearchParams } from "expo-router";
import { ChevronLeft, ListVideo, Play, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { FlatList, TouchableOpacity, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { PlaylistEpisodeRow } from "@/features/playlists/components/PlaylistEpisodeRow";
import { playPlaylistItems } from "@/features/playlists/services/playback";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { router } from "@/lib/navigation";
import type { Playlist, PlaylistItem } from "@/types/playlist";

const PlaylistDetailScreen = () => {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string }>();
  const playlistId = Array.isArray(params.id) ? params.id[0] : params.id;

  const playlists = useAppStore((state) => state.playlists);
  const removePlaylist = useAppStore((state) => state.removePlaylist);
  const removePlaylistItems = useAppStore((state) => state.removePlaylistItems);

  const playlist: Playlist | undefined = playlists.find(
    (playlist) => playlist.id === playlistId,
  );
  const [pendingDelete, setPendingDelete] = useState(false);

  const handlePlay = (items: PlaylistItem[], index: number) => {
    playPlaylistItems(items, index);
  };

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-background">
      <View className="flex-row items-center gap-3 px-4 pt-3 pb-2">
        <HelpTouchable
          help={HELP.back}
          onPress={() => router.back()}
          hitSlop={8}
        >
          <Icon as={ChevronLeft} size={22} className="text-foreground" />
        </HelpTouchable>
        <Text
          className="text-foreground text-[22px] leading-[28px] font-bold flex-1"
          numberOfLines={1}
        >
          {playlist?.name ?? "Playlist"}
        </Text>
        {playlist && (
          <HelpTouchable
            help={HELP.playlistDelete}
            onPress={() => setPendingDelete(true)}
            accessibilityRole="button"
            accessibilityLabel="Delete playlist"
            className="size-9 items-center justify-center rounded-md border border-primary/20 bg-primary/10"
          >
            <Icon as={Trash2} size={15} className="text-primary/70" />
          </HelpTouchable>
        )}
      </View>

      {playlist ? (
        <>
          <FlatList
            style={{ flex: 1 }}
            data={playlist.items}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingBottom: 24,
            }}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View className="items-center justify-center pt-16 px-8 gap-3">
                <Icon
                  as={ListVideo}
                  size={36}
                  className="text-muted-foreground/60"
                />
                <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
                  This playlist is empty.
                </Text>
              </View>
            }
            renderItem={({ item, index }) => (
              <PlaylistEpisodeRow
                item={item}
                index={index}
                onPress={(_pressed, i) => handlePlay(playlist.items, i)}
                onRemove={(pressed) =>
                  removePlaylistItems(playlist.id, [pressed.id])
                }
              />
            )}
          />
          {playlist.items.length > 0 && (
            <View
              className="border-t border-border/40 bg-background px-4 pt-3"
              style={{ paddingBottom: insets.bottom + 12 }}
            >
              <TouchableOpacity
                onPress={() => handlePlay(playlist.items, 0)}
                activeOpacity={0.8}
                className="h-12 flex-row items-center justify-center gap-2 bg-primary rounded-md"
              >
                <Icon
                  as={Play}
                  size={18}
                  className="text-primary-foreground fill-primary-foreground"
                />
                <Text className="text-primary-foreground font-bold text-[15px] leading-[22px]">
                  Play all ({playlist.items.length})
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      ) : (
        <View className="items-center justify-center pt-16 px-8">
          <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
            This playlist no longer exists.
          </Text>
        </View>
      )}

      <ConfirmSheet
        open={pendingDelete}
        title="Delete playlist"
        message={`Remove "${playlist?.name ?? ""}" and its ${
          playlist?.items.length ?? 0
        } episode${(playlist?.items.length ?? 0) === 1 ? "" : "s"}?`}
        actions={[
          { label: "Cancel", variant: "outline", onPress: () => {} },
          {
            label: "Delete",
            variant: "destructive",
            onPress: () => {
              if (playlist) removePlaylist(playlist.id);
              setPendingDelete(false);
              router.back();
            },
          },
        ]}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(false);
        }}
      />
    </SafeAreaView>
  );
};

export default PlaylistDetailScreen;

import { ChevronLeft, ListVideo, Trash2 } from "lucide-react-native";
import { useState } from "react";
import {
  FlatList,
  ImageBackground,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { router } from "@/lib/navigation";
import type { Playlist } from "@/types/playlist";

const PlaylistsScreen = () => {
  const insets = useSafeAreaInsets();
  const playlists = useAppStore((state) => state.playlists);
  const removePlaylist = useAppStore((state) => state.removePlaylist);
  const [pendingDelete, setPendingDelete] = useState<Playlist | null>(null);

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      className="flex-1 bg-background"
    >
      <View className="flex-row items-center gap-3 px-4 pt-3 pb-2">
        <HelpTouchable
          help={HELP.back}
          onPress={() => router.back()}
          hitSlop={8}
        >
          <Icon as={ChevronLeft} size={22} className="text-foreground" />
        </HelpTouchable>
        <Text variant="title" className="text-foreground">
          Playlists
        </Text>
      </View>

      <FlatList
        data={playlists}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: insets.bottom + 24,
        }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View className="items-center justify-center pt-20 px-8 gap-3">
            <Icon
              as={ListVideo}
              size={36}
              className="text-muted-foreground/60"
            />
            <Text className="text-foreground font-bold text-[17px] leading-[24px] text-center">
              No playlists yet
            </Text>
            <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
              Open a season pack, pick a few episodes, and save them as a
              playlist to binge them later.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const cover = item.items[0]?.movie.medium_cover_image;
          const count = item.items.length;
          return (
            <TouchableOpacity
              onPress={() => router.push(`/playlist/${item.id}`)}
              activeOpacity={0.7}
              className="flex-row items-start gap-3 py-3"
            >
              {cover ? (
                <ImageBackground
                  source={{ uri: cover }}
                  className="size-16 rounded-md overflow-hidden"
                  imageStyle={{ borderRadius: 6 }}
                />
              ) : (
                <View className="size-16 rounded-md bg-muted/40 items-center justify-center">
                  <Icon
                    as={ListVideo}
                    size={20}
                    className="text-muted-foreground"
                  />
                </View>
              )}
              <View className="flex-1 pr-2">
                <Text
                  className="text-foreground font-semibold text-[15px] leading-[22px]"
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                <Text className="text-muted-foreground text-[13px] leading-[18px] mt-0.5">
                  {count} episode{count === 1 ? "" : "s"}
                </Text>
              </View>
              <HelpTouchable
                help={HELP.playlistDelete}
                onPress={() => setPendingDelete(item)}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${item.name}`}
                className="size-9 items-center justify-center rounded-md border border-primary/20 bg-primary/10"
              >
                <Icon as={Trash2} size={15} className="text-primary/70" />
              </HelpTouchable>
            </TouchableOpacity>
          );
        }}
      />

      <ConfirmSheet
        open={pendingDelete != null}
        title="Delete playlist"
        message={`Remove "${pendingDelete?.name ?? ""}" and its ${
          pendingDelete?.items.length ?? 0
        } episode${(pendingDelete?.items.length ?? 0) === 1 ? "" : "s"}?`}
        actions={[
          { label: "Cancel", variant: "outline", onPress: () => {} },
          {
            label: "Delete",
            variant: "destructive",
            onPress: () => {
              if (pendingDelete) removePlaylist(pendingDelete.id);
              setPendingDelete(null);
            },
          },
        ]}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      />
    </SafeAreaView>
  );
};

export default PlaylistsScreen;

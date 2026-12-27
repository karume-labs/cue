import { useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Check, ChevronLeft, Heart, Plus } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { episodeLabel } from "@/features/clips/groupByMedia";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import ReelSlide from "@/features/reels/ReelSlide";
import type { ReelEntry } from "@/features/reels/types";
import { stopReelStream } from "@/features/reels/useReelSource";
import { normalizeQuery } from "@/features/search/engine";
import { toast } from "@/features/shared/store/toastStore";
import { formatTime } from "@/lib/format";
import { router } from "@/lib/navigation";
import { clipShareUrl, decodeSharedClip } from "@/lib/share";
import { useCategoriesStore } from "@/stores/categoriesStore";
import { type Clip, useClipsStore } from "@/stores/clipsStore";

// The clips the user kept, one moment per page, the way a short video app
// shows them: swipe up for the next one, tap to pause, double tap to like.
// The same moment opens in the full player from the button at the right.
const ReelScreen = () => {
  const params = useLocalSearchParams<{
    start?: string;
    q?: string;
    category?: string;
    liked?: string;
    kind?: string;
    origin?: string;
    shared?: string;
  }>();
  const query = typeof params.q === "string" ? params.q : "";
  const categoryFilter =
    typeof params.category === "string" && params.category
      ? params.category
      : null;
  const likedOnly = params.liked === "1";
  const kindFilter =
    params.kind === "photo" || params.kind === "video" ? params.kind : null;
  const originFilter =
    params.origin === "shared" || params.origin === "mine"
      ? params.origin
      : null;
  const startId = typeof params.start === "string" ? params.start : undefined;
  // A clip shared by link carries its own data. It opens first in the reel,
  // and can be kept in the user's own clips.
  const sharedRaw =
    typeof params.shared === "string"
      ? params.shared
      : Array.isArray(params.shared)
        ? params.shared[0]
        : undefined;
  const sharedData = useMemo(
    () => (sharedRaw ? decodeSharedClip(sharedRaw) : null),
    [sharedRaw],
  );

  const { height } = Dimensions.get("window");
  const insets = useSafeAreaInsets();
  const clips = useClipsStore((store) => store.clips);
  const setClipLiked = useClipsStore((store) => store.setLiked);
  const addClip = useClipsStore((store) => store.addClip);
  const categories = useCategoriesStore((store) => store.categories);

  const categoryNameById = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );

  // The list is fixed when the reel opens: liking a moment must not reshuffle
  // the pages under the user's finger.
  const [entries] = useState<ReelEntry[]>(() => {
    const searchText = normalizeQuery(query);
    const name = (id?: string) => (id ? categoryNameById.get(id) : undefined);
    const matches = (text: string) =>
      !searchText || normalizeQuery(text).includes(searchText);

    const toEntry = (item: Clip): ReelEntry => ({
      id: item.id,
      title: item.title,
      note: item.note?.trim() || undefined,
      categoryName: name(item.categoryId),
      label: [
        episodeLabel(item.season, item.episode),
        item.kind === "photo"
          ? `${formatTime(item.startSeconds)} · Photo`
          : `${formatTime(item.startSeconds)} → ${formatTime(item.endSeconds)}`,
      ]
        .filter(Boolean)
        .join(" · "),
      kind: item.kind,
      // A cut clip already holds only its own seconds; a moment without a file
      // of its own plays the marked range out of the original instead.
      start: item.path ? 0 : item.startSeconds,
      end: item.path ? undefined : item.endSeconds,
      liked: Boolean(item.liked),
      shareUrl: clipShareUrl(item),
      poster: item.frameUri,
      path: item.path || undefined,
      galleryUri: item.galleryUri,
      mode: item.mode,
      magnet: item.magnet,
      hash: item.hash,
      downloadId: item.downloadId,
      fileIndex: item.fileIndex,
      mediaType: item.mediaType,
      tmdbId: item.tmdbId,
      season: item.season,
      episode: item.episode,
    });

    const list = clips
      .filter((item) => {
        if (categoryFilter && item.categoryId !== categoryFilter) return false;
        if (likedOnly && !item.liked) return false;
        if (kindFilter === "photo" && item.kind !== "photo") return false;
        if (kindFilter === "video" && item.kind === "photo") return false;
        if (originFilter === "shared" && item.origin !== "shared") return false;
        if (originFilter === "mine" && item.origin === "shared") return false;
        return matches(
          [item.title, item.note ?? "", name(item.categoryId) ?? ""].join(" "),
        );
      })
      .map(toEntry);

    if (sharedData) {
      const sharedEntry: ReelEntry = {
        id: "shared-clip",
        title: sharedData.title,
        note: sharedData.note,
        label: [
          episodeLabel(sharedData.season, sharedData.episode),
          `${formatTime(sharedData.start)} → ${formatTime(sharedData.end)}`,
        ]
          .filter(Boolean)
          .join(" · "),
        start: sharedData.start,
        end: sharedData.end,
        liked: false,
        kind: "video",
        mode: sharedData.mode,
        magnet: sharedData.magnet,
        hash: sharedData.hash,
        downloadId: sharedData.downloadId,
        fileIndex: sharedData.fileIndex,
        mediaType: sharedData.mediaType,
        tmdbId: sharedData.tmdbId,
        season: sharedData.season,
        episode: sharedData.episode,
      };
      list.unshift(sharedEntry);
    }
    return list;
  });

  // The like shown on each page comes from the store, so the heart is right
  // even when the same moment was liked from the list.
  const likedById = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const item of clips) map.set(item.id, Boolean(item.liked));
    return map;
  }, [clips]);

  const pages = useMemo(
    () =>
      entries.map((entry) => ({
        ...entry,
        liked: likedById.get(entry.id) ?? entry.liked,
      })),
    [entries, likedById],
  );

  const initialIndex = Math.max(
    0,
    entries.findIndex((entry) => entry.id === startId),
  );
  const [index, setIndex] = useState(initialIndex);
  const [paused, setPaused] = useState(false);
  const [sharedAdded, setSharedAdded] = useState(false);

  const handleAddShared = useCallback(() => {
    if (!sharedData || sharedAdded) return;
    addClip({
      mediaId: `${sharedData.mediaType ?? "movie"}:${sharedData.tmdbId ?? 0}`,
      mediaType: sharedData.mediaType,
      tmdbId: sharedData.tmdbId,
      title: sharedData.title,
      season: sharedData.season,
      episode: sharedData.episode,
      startSeconds: sharedData.start,
      endSeconds: sharedData.end,
      path: "",
      exported: false,
      kind: "video",
      note: sharedData.note,
      mode: sharedData.mode,
      magnet: sharedData.magnet,
      hash: sharedData.hash,
      downloadId: sharedData.downloadId,
      fileIndex: sharedData.fileIndex,
      origin: "shared",
    });
    setSharedAdded(true);
    toast("Added to your clips", "success");
  }, [addClip, sharedAdded, sharedData]);
  const startedHashes = useRef(new Set<string>());

  const trackHash = useCallback((entry: ReelEntry) => {
    // Only a moment that plays from its own source starts a stream; a cut
    // file needs none.
    if (!entry.path && entry.mode === "stream" && entry.hash) {
      startedHashes.current.add(entry.hash);
    }
  }, []);

  // Remember every stream this reel could open, so leaving it stops them all.
  // A stop for a stream that never started does nothing.
  useEffect(() => {
    for (const entry of entries) trackHash(entry);
  }, [entries, trackHash]);

  // Leaving the reel stops every stream it opened.
  const stopAll = useCallback(() => {
    for (const hash of startedHashes.current) {
      stopReelStream({ mode: "stream", hash });
    }
    startedHashes.current.clear();
  }, []);

  // A back gesture must free the torrent too, not only the button.
  useEffect(() => stopAll, [stopAll]);

  const toggleLike = useCallback(
    (entry: ReelEntry) => {
      const next = !(likedById.get(entry.id) ?? entry.liked);
      setClipLiked(entry.id, next);
    },
    [likedById, setClipLiked],
  );

  const openPlayer = useCallback((entry: ReelEntry) => {
    if (entry.path) {
      router.push({
        pathname: "/player/[type]/[id]",
        params: {
          type: entry.mediaType ?? "movie",
          id: String(entry.tmdbId ?? 0),
          mode: "url",
          url: encodeURIComponent(`file://${entry.path}`),
          name: encodeURIComponent(entry.title),
        },
      });
      return;
    }
    if (entry.mode && entry.tmdbId != null) {
      router.push({
        pathname: "/player/[type]/[id]",
        params: {
          type: entry.mediaType ?? "movie",
          id: String(entry.tmdbId),
          mode: entry.mode,
          magnet: entry.magnet ? encodeURIComponent(entry.magnet) : undefined,
          hash: entry.hash,
          downloadId: entry.downloadId,
          fileIndex:
            entry.fileIndex != null ? String(entry.fileIndex) : undefined,
          season: entry.season != null ? String(entry.season) : undefined,
          episode: entry.episode != null ? String(entry.episode) : undefined,
          startAt: String(Math.floor(entry.start)),
        },
      });
      return;
    }
    if (entry.tmdbId != null) {
      router.push(`/media/${entry.mediaType ?? "movie"}/${entry.tmdbId}`);
    }
  }, []);

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.y / height);
    if (next !== index) {
      setIndex(next);
      setPaused(false);
      const entry = pages[next];
      if (entry) trackHash(entry);
    }
  };

  const current = pages[index];

  return (
    <View className="flex-1 bg-black">
      <StatusBar hidden />
      <FlatList
        data={pages}
        keyExtractor={(entry) => entry.id}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        initialScrollIndex={initialIndex}
        getItemLayout={(_, itemIndex) => ({
          length: height,
          offset: height * itemIndex,
          index: itemIndex,
        })}
        onMomentumScrollEnd={handleScrollEnd}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        windowSize={3}
        renderItem={({ item, index: itemIndex }) => (
          <ReelSlide
            entry={item}
            height={height}
            active={itemIndex === index}
            paused={paused}
            onTogglePaused={() => setPaused((value) => !value)}
            onLike={toggleLike}
            onOpenPlayer={openPlayer}
          />
        )}
      />

      {/* One bar for the whole reel: back, what is playing, and where it is. */}
      <View
        className="absolute left-0 right-0 flex-row items-center px-3"
        style={{ top: insets.top + 8, gap: 10 }}
        pointerEvents="box-none"
      >
        <HelpTouchable
          help={HELP.reelClose}
          onPress={() => {
            stopAll();
            router.back();
          }}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Close the reel"
          className="size-10 items-center justify-center rounded-md bg-black/50"
        >
          <Icon as={ChevronLeft} size={22} className="text-white" />
        </HelpTouchable>
        <View className="flex-1 flex-row items-center" style={{ gap: 6 }}>
          <Text className="text-[13px] leading-[18px] font-semibold text-white">
            Clips
          </Text>
          {likedOnly && (
            <Icon
              as={Heart}
              size={13}
              className="text-primary"
              fill="#A78BFA"
            />
          )}
          {current?.categoryName && (
            <Text
              numberOfLines={1}
              className="text-[13px] leading-[18px] text-white/70"
            >
              · {current.categoryName}
            </Text>
          )}
        </View>
        <Text className="text-[13px] leading-[18px] font-semibold text-white/70">
          {pages.length > 0 ? `${index + 1} / ${pages.length}` : "0 / 0"}
        </Text>
      </View>

      {sharedData && current?.id === "shared-clip" && (
        <View
          className="absolute left-0 right-0 items-center px-4"
          style={{ top: insets.top + 60 }}
          pointerEvents="box-none"
        >
          <TouchableOpacity
            onPress={handleAddShared}
            disabled={sharedAdded}
            accessibilityRole="button"
            accessibilityLabel={
              sharedAdded ? "Added to your clips" : "Add to my clips"
            }
            className={`flex-row items-center rounded-md px-4 h-10 ${
              sharedAdded ? "bg-black/60" : "bg-primary"
            }`}
            style={{ gap: 6 }}
          >
            <Icon
              as={sharedAdded ? Check : Plus}
              size={16}
              className={sharedAdded ? "text-white" : "text-primary-foreground"}
            />
            <Text
              className={`text-[13px] leading-[18px] font-semibold ${
                sharedAdded ? "text-white" : "text-primary-foreground"
              }`}
            >
              {sharedAdded ? "Added to your clips" : "Add to my clips"}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {pages.length === 0 && (
        <View className="absolute inset-0 items-center justify-center px-8">
          <Text className="text-center text-[15px] leading-[22px] text-white/80">
            Nothing to show here yet. Like a moment, or clear the filter, to see
            it in the reel.
          </Text>
        </View>
      )}
    </View>
  );
};

export default ReelScreen;

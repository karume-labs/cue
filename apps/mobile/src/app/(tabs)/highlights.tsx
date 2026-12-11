import { router } from "expo-router";
import {
  Film,
  Heart,
  Highlighter,
  Scissors,
  Tag,
  Trash2,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  FlatList,
  Image,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import FloatingSwitch from "@/components/core/FloatingSwitch";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  type SearchDoc,
  useAdvancedSearch,
} from "@/features/advanced-search/useAdvancedSearch";
import { CreditLine } from "@/features/credits/components/CreditLine";
import { useCredit } from "@/features/credits/gate";
import CategorySheet from "@/features/highlights/CategorySheet";
import {
  episodeLabel,
  groupByMedia,
  type MediaGroup,
} from "@/features/highlights/groupByMedia";
import { useEpisodeInfo } from "@/features/highlights/useEpisodeInfo";
import ScreenTip from "@/features/onboarding/components/ScreenTip";
import { normalizeQuery } from "@/features/search/engine";
import SearchField from "@/features/search/SearchField";
import { ConfirmDialog } from "@/features/shared/components/ConfirmDialog";
import { tabBarSpace } from "@/lib/constants";
import { formatTime } from "@/lib/format";
import { useTabBarScroll } from "@/lib/tabBarScroll";
import { useCategoriesStore } from "@/stores/categoriesStore";
import { type Clip, useClipsStore } from "@/stores/clipsStore";
import { type Highlight, useHighlightsStore } from "@/stores/highlightsStore";

// Highlights tab: saved moments (with notes) and the clips the user cut.
// Both lists group their items by media, so everything from one show or film
// sits together, and each card shows a still from inside the marked range.
const HighlightsScreen = () => {
  const [segment, setSegment] = useState<"highlights" | "clips">("highlights");
  const insets = useSafeAreaInsets();
  const tabScroll = useTabBarScroll();
  const highlights = useHighlightsStore((store) => store.highlights);
  const removeHighlight = useHighlightsStore((store) => store.removeHighlight);
  const clips = useClipsStore((store) => store.clips);
  const removeClip = useClipsStore((store) => store.removeClip);
  const setClipCategory = useClipsStore((store) => store.setCategory);
  const setHighlightCategory = useHighlightsStore((store) => store.setCategory);
  const categories = useCategoriesStore((store) => store.categories);
  // An empty Highlights list is a rest moment: nothing is in progress.
  const credit = useCredit("highlights_empty");

  // Filter by category, and tag an item from its card.
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  // Text search over the title, the note and the category name.
  const [query, setQuery] = useState("");
  // Only the moments the user liked, which is how a small set of favourites
  // is kept without a second list.
  const [likedOnly, setLikedOnly] = useState(false);
  // A delete waits for a second tap: the moment is gone for good.
  const [pendingDelete, setPendingDelete] = useState<{
    kind: "clip" | "highlight";
    id: string;
    label: string;
  } | null>(null);
  const searchText = normalizeQuery(query);
  const [categoryTarget, setCategoryTarget] = useState<{
    id: string;
    kind: "clip" | "highlight";
    current?: string;
  } | null>(null);
  // Map, so the filter does not depend on a function that changes every render.
  const categoryNameById = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );
  const categoryName = (id?: string) =>
    id ? categoryNameById.get(id) : undefined;

  // A card matches when its title, note or category contains the words typed,
  // so "bunny" and "meadow" find the same moment. Both filters run together.
  const visibleHighlights = useMemo(
    () =>
      highlights.filter((item) => {
        if (filterCategory && item.categoryId !== filterCategory) return false;
        if (likedOnly && !item.liked) return false;
        if (!searchText) return true;
        const text = [
          item.title,
          item.note,
          (item.categoryId && categoryNameById.get(item.categoryId)) || "",
        ].join(" ");
        return normalizeQuery(text).includes(searchText);
      }),
    [highlights, filterCategory, likedOnly, searchText, categoryNameById],
  );
  const visibleClips = useMemo(
    () =>
      clips.filter((item) => {
        if (filterCategory && item.categoryId !== filterCategory) return false;
        if (likedOnly && !item.liked) return false;
        if (!searchText) return true;
        const text = [
          item.title,
          (item.categoryId && categoryNameById.get(item.categoryId)) || "",
        ].join(" ");
        return normalizeQuery(text).includes(searchText);
      }),
    [clips, filterCategory, likedOnly, searchText, categoryNameById],
  );

  // Notes are their own corpus: a note is a sentence the user wrote, so it is
  // matched by meaning as well as by word.
  const noteDocs = useMemo<SearchDoc[]>(
    () =>
      highlights.map((item) => ({
        id: `note:${item.id}`,
        names: [item.title],
        text: [
          item.note,
          (item.categoryId && categoryNameById.get(item.categoryId)) || "",
        ]
          .filter(Boolean)
          .join(" "),
      })),
    [highlights, categoryNameById],
  );
  const advanced = useAdvancedSearch({ query, docs: noteDocs });

  // The engine's order wins when it has one, so a note found by meaning sits
  // where it belongs instead of at the end.
  const orderedHighlights = useMemo(() => {
    if (!searchText || advanced.ids.length === 0) return visibleHighlights;
    const order = new Map(
      advanced.ids.map((id, index) => [id.replace(/^note:/, ""), index]),
    );
    const ranked = visibleHighlights
      .filter((item) => order.has(item.id))
      .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    return ranked.length > 0 ? ranked : visibleHighlights;
  }, [visibleHighlights, advanced.ids, searchText]);

  const highlightGroups = useMemo(
    () => groupByMedia(orderedHighlights),
    [orderedHighlights],
  );
  const clipGroups = useMemo(() => groupByMedia(visibleClips), [visibleClips]);
  // One list at a time; the two kinds differ, so the union is spelled out.
  const groups = (segment === "clips"
    ? clipGroups
    : highlightGroups) as unknown as MediaGroup<Highlight | Clip>[];

  // A tap plays the reel from that moment: full screen, one moment per page.
  // The reel carries the filters, so its pages are the cards on screen.
  const openReel = (id: string) => {
    router.push({
      pathname: "/reel",
      params: {
        kind: segment,
        start: id,
        q: query.trim() || undefined,
        category: filterCategory ?? undefined,
        liked: likedOnly ? "1" : undefined,
      },
    });
  };

  return (
    <View className="flex-1 bg-background">
      {/* style, not className: Uniwind does not style this component, and a
          list with flex:1 inside an auto-height box measured 0 and drew nothing. */}
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <View className="px-5 pt-4 pb-2">
          <Text variant="title" className="text-foreground">
            Highlights
          </Text>
        </View>

        <View className="px-5 pb-3 flex-row">
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder="Search titles, notes, categories..."
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-3 max-h-9"
          contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
        >
          <TouchableOpacity
            onPress={() => setLikedOnly((value) => !value)}
            accessibilityRole="button"
            accessibilityLabel={
              likedOnly ? "Show every moment" : "Show only liked moments"
            }
            accessibilityState={{ selected: likedOnly }}
            className={`px-3 min-h-9 rounded-full border flex-row items-center gap-1.5 justify-center ${likedOnly ? "bg-primary/15 border-primary/40" : "bg-muted/40 border-border/50"}`}
          >
            <Icon
              as={Heart}
              size={12}
              className={likedOnly ? "text-primary" : "text-muted-foreground"}
              fill={likedOnly ? "currentColor" : "transparent"}
            />
            <Text
              className={`text-[13px] leading-[18px] font-semibold ${likedOnly ? "text-primary" : "text-muted-foreground"}`}
            >
              Liked
            </Text>
          </TouchableOpacity>
          {[{ id: null as string | null, name: "All" }, ...categories].map(
            (category) => {
              const active = filterCategory === category.id;
              return (
                <TouchableOpacity
                  key={category.id ?? "all"}
                  onPress={() => setFilterCategory(category.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Filter by ${category.name}`}
                  accessibilityState={active ? { selected: true } : {}}
                  className={`px-3 min-h-9 rounded-full border items-center justify-center ${active ? "bg-primary/15 border-primary/40" : "bg-muted/40 border-border/50"}`}
                >
                  <Text
                    className={`text-[13px] leading-[18px] font-semibold ${active ? "text-primary" : "text-muted-foreground"}`}
                  >
                    {category.name}
                  </Text>
                </TouchableOpacity>
              );
            },
          )}
        </ScrollView>

        {groups.length === 0 &&
          (searchText ? (
            <View className="px-5 py-10 items-center">
              <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
                Nothing here matches "{query.trim()}".
              </Text>
            </View>
          ) : likedOnly ? (
            <View className="px-5 py-10 items-center">
              <Icon as={Heart} size={22} className="text-muted-foreground" />
              <Text className="mt-3 text-muted-foreground text-[15px] leading-[22px] text-center">
                Nothing liked yet. Double tap a moment in the reel to like it.
              </Text>
            </View>
          ) : (
            <EmptyState segment={segment} credit={credit} />
          ))}

        <FlatList
          {...tabScroll}
          data={groups}
          keyExtractor={(group) => group.mediaId}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 20,
            // Room for the floating switch, so it never covers the last card.
            paddingBottom: tabBarSpace(insets.bottom) + 72,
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
                      categoryName={categoryName((item as Clip).categoryId)}
                      onTag={() =>
                        setCategoryTarget({
                          id: item.id,
                          kind: "clip",
                          current: (item as Clip).categoryId,
                        })
                      }
                      onOpen={() => openReel(item.id)}
                      onDelete={() =>
                        setPendingDelete({
                          kind: "clip",
                          id: item.id,
                          label: item.title,
                        })
                      }
                    />
                  ) : (
                    <HighlightCard
                      key={item.id}
                      highlight={item as Highlight}
                      categoryName={categoryName(
                        (item as Highlight).categoryId,
                      )}
                      onTag={() =>
                        setCategoryTarget({
                          id: item.id,
                          kind: "highlight",
                          current: (item as Highlight).categoryId,
                        })
                      }
                      onOpen={() => openReel(item.id)}
                      onDelete={() =>
                        setPendingDelete({
                          kind: "highlight",
                          id: item.id,
                          label: item.title,
                        })
                      }
                    />
                  ),
                )}
              </View>
            </View>
          )}
        />
        <ScreenTip tipId="highlights" path="/highlights" />
      </SafeAreaView>

      <FloatingSwitch
        label={segment === "highlights" ? "Clips" : "Highlights"}
        icon={segment === "highlights" ? Scissors : Highlighter}
        accessibilityLabel={
          segment === "highlights" ? "Show your clips" : "Show your highlights"
        }
        onPress={() =>
          setSegment((current) =>
            current === "highlights" ? "clips" : "highlights",
          )
        }
        bottom={tabBarSpace(insets.bottom)}
      />

      <ConfirmDialog
        open={pendingDelete != null}
        title={
          pendingDelete?.kind === "clip" ? "Delete clip" : "Delete highlight"
        }
        message={
          pendingDelete?.kind === "clip"
            ? `Remove "${pendingDelete?.label ?? ""}" from your clips? This cannot be undone.`
            : `Remove "${pendingDelete?.label ?? ""}" and its note? This cannot be undone.`
        }
        actions={[
          { label: "Cancel", variant: "outline", onPress: () => {} },
          {
            label: "Delete",
            variant: "destructive",
            onPress: () => {
              if (!pendingDelete) return;
              if (pendingDelete.kind === "clip") removeClip(pendingDelete.id);
              else removeHighlight(pendingDelete.id);
              setPendingDelete(null);
            },
          },
        ]}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      />

      <CategorySheet
        visible={categoryTarget != null}
        selectedId={categoryTarget?.current}
        onSelect={(categoryId) => {
          if (!categoryTarget) return;
          if (categoryTarget.kind === "clip") {
            setClipCategory(categoryTarget.id, categoryId ?? undefined);
          } else {
            setHighlightCategory(categoryTarget.id, categoryId ?? undefined);
          }
          setFilterCategory(null);
          setCategoryTarget(null);
        }}
        onClose={() => setCategoryTarget(null)}
      />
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

const ClipCard: React.FC<{
  clip: Clip;
  categoryName?: string;
  onOpen: () => void;
  onTag: () => void;
  onDelete: () => void;
}> = ({ clip, categoryName, onOpen, onTag, onDelete }) => {
  const info = useEpisodeInfo(
    clip.mediaType,
    clip.tmdbId,
    clip.season,
    clip.episode,
  );
  const label = episodeLabel(clip.season, clip.episode);
  return (
    <View className="bg-card border border-border/50 rounded-xl p-3 flex-row gap-3">
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onOpen}
        accessibilityLabel={`Play clip ${clip.title}`}
      >
        <MomentThumb
          frameUri={clip.frameUri}
          stillUrl={info.stillUrl}
          icon={Film}
        />
      </TouchableOpacity>
      <View className="flex-1">
        <View className="flex-row items-start justify-between">
          <TouchableOpacity
            className="flex-1"
            activeOpacity={0.7}
            onPress={onOpen}
            accessibilityLabel={`Play clip ${clip.title}`}
          >
            <Text className="text-primary text-[13px] leading-[18px] font-semibold">
              {label ? `${label} · ` : ""}
              {formatTime(clip.startSeconds)} → {formatTime(clip.endSeconds)}
            </Text>
          </TouchableOpacity>
          <View className="flex-row items-center gap-1">
            <TouchableOpacity
              onPress={onTag}
              accessibilityLabel={
                categoryName ? `Category: ${categoryName}` : "Add a category"
              }
              className="size-8 items-center justify-center bg-muted rounded-xs"
            >
              <Icon
                as={Tag}
                size={14}
                className={
                  categoryName ? "text-primary" : "text-muted-foreground"
                }
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onDelete}
              accessibilityLabel="Delete clip"
              className="size-8 items-center justify-center bg-muted rounded-xs"
            >
              <Icon as={Trash2} size={14} className="text-muted-foreground" />
            </TouchableOpacity>
          </View>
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
          {clip.path
            ? clip.galleryUri
              ? "Saved to gallery"
              : "Saved in app storage"
            : "Cut failed, moment kept"}
          {categoryName ? ` · ${categoryName}` : ""} ·{" "}
          {new Date(clip.createdAt).toLocaleDateString()}
        </Text>
      </View>
    </View>
  );
};

const HighlightCard: React.FC<{
  highlight: Highlight;
  categoryName?: string;
  onTag: () => void;
  onOpen: () => void;
  onDelete: () => void;
}> = ({ highlight, categoryName, onTag, onOpen, onDelete }) => {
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
            {categoryName ? `${categoryName} · ` : ""}
            {new Date(highlight.createdAt).toLocaleDateString()}
          </Text>
        </TouchableOpacity>
      </View>
      <View className="self-start gap-1">
        <TouchableOpacity
          onPress={onTag}
          accessibilityLabel={
            categoryName ? `Category: ${categoryName}` : "Add a category"
          }
          className="size-8 items-center justify-center bg-muted rounded-xs"
        >
          <Icon
            as={Tag}
            size={14}
            className={categoryName ? "text-primary" : "text-muted-foreground"}
          />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onDelete}
          accessibilityLabel="Delete highlight"
          className="size-8 items-center justify-center bg-muted rounded-xs"
        >
          <Icon as={Trash2} size={14} className="text-muted-foreground" />
        </TouchableOpacity>
      </View>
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

import { router } from "expo-router";
import {
  Check,
  Download,
  Film,
  Heart,
  Image as ImageIcon,
  Pencil,
  Scissors,
  Share2,
  Tag,
  Trash2,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  type SearchDoc,
  useAdvancedSearch,
} from "@/features/advanced-search/useAdvancedSearch";
import CategorySheet from "@/features/clips/CategorySheet";
import ClipEditSheet from "@/features/clips/ClipEditSheet";
import ClipsFilterButton, {
  type ClipKindFilter,
  type ClipOriginFilter,
} from "@/features/clips/components/ClipsFilterButton";
import { episodeLabel, groupByMedia } from "@/features/clips/groupByMedia";
import { reelEntryFromClip, saveMomentFile } from "@/features/clips/saveMoment";
import { useEpisodeInfo } from "@/features/clips/useEpisodeInfo";
import { CreditLine } from "@/features/credits/components/CreditLine";
import { useCredit } from "@/features/credits/gate";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import ScreenTip from "@/features/onboarding/components/ScreenTip";
import { normalizeQuery } from "@/features/search/engine";
import SearchField from "@/features/search/SearchField";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";
import { toast } from "@/features/shared/store/toastStore";
import { PRIMARY } from "@/lib/colors";
import { tabBarSpace } from "@/lib/constants";
import { formatTime } from "@/lib/format";
import { shareClip } from "@/lib/share";
import { useTabBarScroll } from "@/lib/tabBarScroll";
import { saveFileToGallery } from "@/services/clips/ClipService";
import { useCategoriesStore } from "@/stores/categoriesStore";
import { type Clip, useClipsStore } from "@/stores/clipsStore";

// Clips tab: the moments the user kept, with their notes and categories, and
// the short videos cut out of them. Everything groups by media, so all of one
// show or film sits together, and each card shows a still from inside the
// marked range.
const ClipsScreen = () => {
  const insets = useSafeAreaInsets();
  const tabScroll = useTabBarScroll();
  const clips = useClipsStore((store) => store.clips);
  const removeClip = useClipsStore((store) => store.removeClip);
  const setClipCategory = useClipsStore((store) => store.setCategory);
  const categories = useCategoriesStore((store) => store.categories);
  // An empty Clips list is a rest moment: nothing is in progress.
  const credit = useCredit("clips_empty");
  // Filter by category, and tag an item from its card.
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  // Text search over the title, the note and the category name.
  const [query, setQuery] = useState("");
  // Only the moments the user liked, which is how a small set of favourites
  // is kept without a second list.
  const [likedOnly, setLikedOnly] = useState(false);
  // Videos only, photos only, or both.
  const [filterKind, setFilterKind] = useState<ClipKindFilter>("all");
  // Clips the user made, or clips added from a shared link.
  const [filterOrigin, setFilterOrigin] = useState<ClipOriginFilter>("all");
  // A delete waits for a second tap: the moment is gone for good.
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [editingClip, setEditingClip] = useState<Clip | null>(null);
  const searchText = normalizeQuery(query);
  const [categoryTarget, setCategoryTarget] = useState<{
    id: string;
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
  const visibleClips = useMemo(
    () =>
      clips.filter((item) => {
        if (filterCategory && item.categoryId !== filterCategory) return false;
        if (likedOnly && !item.liked) return false;
        if (filterKind === "photo" && item.kind !== "photo") return false;
        if (filterKind === "video" && item.kind === "photo") return false;
        if (filterOrigin === "shared" && item.origin !== "shared") return false;
        if (filterOrigin === "mine" && item.origin === "shared") return false;
        if (!searchText) return true;
        const text = [
          item.title,
          item.note ?? "",
          (item.categoryId && categoryNameById.get(item.categoryId)) || "",
        ].join(" ");
        return normalizeQuery(text).includes(searchText);
      }),
    [
      clips,
      filterCategory,
      filterKind,
      filterOrigin,
      likedOnly,
      searchText,
      categoryNameById,
    ],
  );

  // Notes are their own corpus: a note is a sentence the user wrote, so it is
  // matched by meaning as well as by word.
  const noteDocs = useMemo<SearchDoc[]>(
    () =>
      clips
        .filter((item) => (item.note ?? "").trim().length > 0)
        .map((item) => ({
          id: `note:${item.id}`,
          names: [item.title],
          text: [
            item.note ?? "",
            (item.categoryId && categoryNameById.get(item.categoryId)) || "",
          ]
            .filter(Boolean)
            .join(" "),
        })),
    [clips, categoryNameById],
  );
  const advanced = useAdvancedSearch({ query, docs: noteDocs });

  // The engine's order wins when it has one, so a note found by meaning sits
  // where it belongs instead of at the end.
  const orderedClips = useMemo(() => {
    if (!searchText || advanced.ids.length === 0) return visibleClips;
    const order = new Map(
      advanced.ids.map((id, index) => [id.replace(/^note:/, ""), index]),
    );
    const ranked = visibleClips
      .filter((item) => order.has(item.id))
      .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    return ranked.length > 0 ? ranked : visibleClips;
  }, [visibleClips, advanced.ids, searchText]);

  const groups = useMemo(() => groupByMedia(orderedClips), [orderedClips]);

  // A tap plays the reel from that moment: full screen, one moment per page.
  // The reel carries the filters, so its pages are the cards on screen.
  const openReel = (id: string) => {
    router.push({
      pathname: "/reel",
      params: {
        start: id,
        q: query.trim() || undefined,
        category: filterCategory ?? undefined,
        liked: likedOnly ? "1" : undefined,
        kind: filterKind !== "all" ? filterKind : undefined,
        origin: filterOrigin !== "all" ? filterOrigin : undefined,
      },
    });
  };

  return (
    <View className="flex-1 bg-background">
      {/* style, not className: Uniwind does not style this component, and a
          list with flex:1 inside an auto-height box measured 0 and drew nothing. */}
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <View className="px-5 pt-3 pb-2">
          <Text variant="title" className="text-foreground">
            Clips
          </Text>
        </View>

        <View className="px-5 pb-3 flex-row items-center gap-3">
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder="Search titles, notes, categories..."
          />
          <ClipsFilterButton
            likedOnly={likedOnly}
            categoryId={filterCategory}
            kind={filterKind}
            origin={filterOrigin}
            categories={categories}
            onChange={(next) => {
              setLikedOnly(next.likedOnly);
              setFilterCategory(next.categoryId);
              setFilterKind(next.kind);
              setFilterOrigin(next.origin);
            }}
          />
        </View>

        {groups.length === 0 &&
          (searchText ? (
            <View className="px-5 py-10 items-center">
              <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
                Nothing here matches "{query.trim()}".
              </Text>
            </View>
          ) : likedOnly || filterKind !== "all" || filterOrigin !== "all" ? (
            <View className="px-5 py-10 items-center">
              <Icon
                as={
                  likedOnly
                    ? Heart
                    : filterOrigin === "shared"
                      ? Share2
                      : filterKind === "photo"
                        ? ImageIcon
                        : Film
                }
                size={22}
                className="text-muted-foreground"
              />
              <Text className="mt-3 text-muted-foreground text-[15px] leading-[22px] text-center">
                {filterKind === "photo"
                  ? "No photos yet. Open the clip sheet in the player and tap Save photo."
                  : filterKind === "video"
                    ? "No video clips yet."
                    : filterOrigin === "shared"
                      ? "No shared clips yet. Open a shared clip link and tap Add to my clips."
                      : filterOrigin === "mine"
                        ? "No clips of your own yet."
                        : "Nothing liked yet. Double tap a moment in the reel to like it."}
              </Text>
            </View>
          ) : (
            <EmptyState credit={credit} />
          ))}

        <FlatList
          {...tabScroll}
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
                {group.items.map((clip) => (
                  <ClipCard
                    key={clip.id}
                    clip={clip}
                    categoryName={categoryName(clip.categoryId)}
                    onTag={() =>
                      setCategoryTarget({
                        id: clip.id,
                        current: clip.categoryId,
                      })
                    }
                    onOpen={() => openReel(clip.id)}
                    onEdit={() => setEditingClip(clip)}
                    onDelete={() =>
                      setPendingDelete({ id: clip.id, label: clip.title })
                    }
                  />
                ))}
              </View>
            </View>
          )}
        />
        <ScreenTip tipId="clips" path="/clips" />
      </SafeAreaView>

      <ConfirmSheet
        open={pendingDelete != null}
        title="Delete clip"
        message={`Remove "${pendingDelete?.label ?? ""}" from your clips? This cannot be undone.`}
        actions={[
          { label: "Cancel", variant: "outline", onPress: () => {} },
          {
            label: "Delete",
            variant: "destructive",
            onPress: () => {
              if (!pendingDelete) return;
              removeClip(pendingDelete.id);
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
          setClipCategory(categoryTarget.id, categoryId ?? undefined);
          setFilterCategory(null);
          setCategoryTarget(null);
        }}
        onClose={() => setCategoryTarget(null)}
      />

      <ClipEditSheet clip={editingClip} onClose={() => setEditingClip(null)} />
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
  onEdit: () => void;
  onTag: () => void;
  onDelete: () => void;
}> = ({ clip, categoryName, onOpen, onEdit, onTag, onDelete }) => {
  const info = useEpisodeInfo(
    clip.mediaType,
    clip.tmdbId,
    clip.season,
    clip.episode,
  );
  const label = episodeLabel(clip.season, clip.episode);
  const isPhoto = clip.kind === "photo";
  const setClipPath = useClipsStore((store) => store.setPath);
  const [saving, setSaving] = useState(false);
  // The gallery copy is what makes a clip or photo live on the device, so the
  // save button stays until the gallery has it.
  const inGallery = Boolean(clip.galleryUri);
  const hasFile = Boolean(clip.path);
  const handleSave = async () => {
    if (saving || inGallery) return;
    if (!hasFile && isPhoto) return;
    setSaving(true);
    try {
      if (hasFile) {
        const galleryUri = await saveFileToGallery(clip.path);
        if (galleryUri) {
          setClipPath(clip.id, clip.path, galleryUri);
          toast("Saved to your device", "success");
        } else {
          toast(
            "Photo access is off. Turn it on in Settings or in onboarding, then try again.",
            "error",
          );
        }
      } else {
        const result = await saveMomentFile(reelEntryFromClip(clip));
        toast(
          result.galleryUri
            ? "Saved to your device"
            : "Clip saved in app storage. Gallery save failed.",
          result.galleryUri ? "success" : "error",
        );
      }
    } catch {
      // Keep the card as it is: the range is still stored.
      toast("Could not save to your device", "error");
    } finally {
      setSaving(false);
    }
  };
  // A clip without a file is either a moment kept with its note, or a cut that
  // failed after the moment was already saved.
  const status = clip.path
    ? clip.galleryUri
      ? isPhoto
        ? "Photo saved to gallery"
        : "Saved to gallery"
      : isPhoto
        ? "Photo saved in app storage"
        : "Saved in app storage"
    : clip.exported
      ? isPhoto
        ? "Photo save failed, moment kept"
        : "Cut failed, moment kept"
      : isPhoto
        ? "Photo moment"
        : "Moment saved, no video";
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={
        isPhoto ? `Open photo ${clip.title}` : `Play clip ${clip.title}`
      }
      className="bg-card border border-border/50 rounded-md p-3 flex-row gap-3"
    >
      <MomentThumb
        frameUri={
          isPhoto && clip.path
            ? clip.path.startsWith("file://")
              ? clip.path
              : `file://${clip.path}`
            : clip.frameUri
        }
        stillUrl={info.stillUrl}
        icon={isPhoto ? ImageIcon : Film}
      />
      <View className="flex-1">
        <View className="flex-row items-start justify-between">
          <View className="flex-1">
            <Text className="text-primary text-[13px] leading-[18px] font-semibold">
              {label ? `${label} · ` : ""}
              {isPhoto
                ? `${formatTime(clip.startSeconds)} · Photo`
                : `${formatTime(clip.startSeconds)} → ${formatTime(clip.endSeconds)}`}
            </Text>
          </View>
          <View className="flex-row items-center gap-1">
            {!inGallery && (hasFile || !isPhoto) && (
              <HelpTouchable
                help={HELP.clipSave}
                onPress={handleSave}
                disabled={saving}
                accessibilityLabel="Save to device"
                accessibilityState={{ busy: saving, disabled: saving }}
                className="size-8 items-center justify-center bg-muted rounded-xs"
              >
                {saving ? (
                  <ActivityIndicator size="small" color={PRIMARY} />
                ) : (
                  <Icon as={Download} size={14} className="text-foreground" />
                )}
              </HelpTouchable>
            )}
            {inGallery && (
              <View
                accessibilityLabel={isPhoto ? "Photo saved" : "Clip saved"}
                className="size-8 items-center justify-center bg-muted rounded-xs"
              >
                <Icon as={Check} size={14} className="text-primary" />
              </View>
            )}
            <HelpTouchable
              help={HELP.clipEdit}
              onPress={onEdit}
              accessibilityLabel="Edit clip"
              className="size-8 items-center justify-center bg-muted rounded-xs"
            >
              <Icon as={Pencil} size={14} className="text-muted-foreground" />
            </HelpTouchable>
            <HelpTouchable
              help={HELP.clipShare}
              onPress={() => {
                void shareClip(clip);
              }}
              accessibilityLabel="Share clip"
              className="size-8 items-center justify-center bg-muted rounded-xs"
            >
              <Icon as={Share2} size={14} className="text-muted-foreground" />
            </HelpTouchable>
            <HelpTouchable
              help={HELP.clipCategory(categoryName)}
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
            </HelpTouchable>
            <HelpTouchable
              help={HELP.clipDelete}
              onPress={onDelete}
              accessibilityLabel="Delete clip"
              className="size-8 items-center justify-center bg-muted rounded-xs"
            >
              <Icon as={Trash2} size={14} className="text-muted-foreground" />
            </HelpTouchable>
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
        {clip.note ? (
          <Text className="text-foreground text-[15px] leading-[22px] mt-1">
            {clip.note}
          </Text>
        ) : null}
        <Text className="text-muted-foreground text-[13px] leading-[18px] mt-1">
          {clip.origin === "shared" ? "From a shared link · " : ""}
          {status}
          {categoryName ? ` · ${categoryName}` : ""} ·{" "}
          {new Date(clip.createdAt).toLocaleDateString()}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const EmptyState: React.FC<{ credit: ReturnType<typeof useCredit> }> = ({
  credit,
}) => (
  <View className="items-center pt-16 gap-3 px-6">
    <View className="size-14 rounded-md bg-card border border-border/60 items-center justify-center">
      <Icon as={Scissors} size={22} className="text-primary" />
    </View>
    <Text className="text-foreground font-bold text-[17px] leading-[24px] text-center">
      No clips yet
    </Text>
    <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
      In the player, tap the scissors to mark a moment. Save it with a short
      note, export it as a short video, or save a photo with subtitles. Clips
      save to your gallery.
    </Text>
    {credit.item && (
      <View className="mt-6 w-full max-w-[420px]">
        <CreditLine item={credit.item} onDismiss={credit.dismiss} />
      </View>
    )}
  </View>
);

export default ClipsScreen;

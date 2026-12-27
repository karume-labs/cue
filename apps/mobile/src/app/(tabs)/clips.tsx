import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import {
  EllipsisVertical,
  Film,
  Heart,
  Image as ImageIcon,
  Scissors,
  Share2,
} from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Image, TouchableOpacity, View } from "react-native";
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
import ClipActionsSheet from "@/features/clips/ClipActionsSheet";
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
import PhotoSheet from "@/features/player/components/PhotoSheet";
import {
  resolveReelEntryUri,
  stopReelStream,
} from "@/features/reels/useReelSource";
import { normalizeQuery } from "@/features/search/engine";
import SearchField from "@/features/search/SearchField";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";
import { toast } from "@/features/shared/store/toastStore";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { tabBarSpace } from "@/lib/constants";
import { formatTime } from "@/lib/format";
import { router } from "@/lib/navigation";
import { shareClip } from "@/lib/share";
import { loadSubtitleCues, type SubtitleCue } from "@/lib/subtitles";
import { useTabBarScroll } from "@/lib/tabBarScroll";
import {
  deleteClipFile,
  exportClip,
  exportPhoto,
  type PhotoSubtitleOptions,
  saveFileToGallery,
} from "@/services/clips/ClipService";
import { autoFetchSubtitle } from "@/services/subtitles/autoFetch";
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
  const addClip = useClipsStore((store) => store.addClip);
  const setClipPath = useClipsStore((store) => store.setPath);
  const setClipFrame = useClipsStore((store) => store.setFrame);
  const updateClip = useClipsStore((store) => store.updateClip);
  const categories = useCategoriesStore((store) => store.categories);
  const subtitlePrefs = useAppStore((state) => state.settings.subtitlePrefs);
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
  const [actionClip, setActionClip] = useState<Clip | null>(null);
  const actionsSheetRef = useRef<BottomSheetModal>(null);
  const [editExporting, setEditExporting] = useState(false);
  const [editMessage, setEditMessage] = useState<string | null>(null);
  const [photoTarget, setPhotoTarget] = useState<{
    clip: Clip;
    /** Where the photo editor shows the frame, in the clip's timeline. */
    frameTime: number;
    /** Where to grab the frame inside the file, in seconds. */
    exportTime: number;
    note?: string;
  } | null>(null);
  const [photoCues, setPhotoCues] = useState<SubtitleCue[]>([]);
  const [photoExporting, setPhotoExporting] = useState(false);
  const [photoMessage, setPhotoMessage] = useState<string | null>(null);
  const savingClipRef = useRef<string | null>(null);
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

  // A screenshot from the clip editor gets the subtitle lines around its
  // start moment when they are on the phone or can be fetched for the title.
  useEffect(() => {
    if (!photoTarget) return;
    let cancelled = false;
    setPhotoCues([]);
    const { clip } = photoTarget;
    const loadCues = async () => {
      // A cut clip file starts at zero; cues from the source do not line up.
      if (clip.path) return;
      const download = clip.downloadId
        ? useAppStore.getState().downloads[clip.downloadId]
        : undefined;
      if (download?.localSubtitlePath) {
        const cues = await loadSubtitleCues(download.localSubtitlePath);
        if (!cancelled) setPhotoCues(cues);
        return;
      }
      if (!clip.tmdbId || !clip.mediaType) return;
      const locale =
        Intl.DateTimeFormat().resolvedOptions().locale?.slice(0, 2) || "en";
      const found = await autoFetchSubtitle({
        tmdbId: clip.tmdbId,
        type: clip.mediaType,
        season: clip.season,
        episode: clip.episode,
        language: locale,
      }).catch(() => null);
      if (!found || cancelled) return;
      const cues = await loadSubtitleCues(found.uri);
      if (!cancelled) setPhotoCues(cues);
    };
    void loadCues();
    return () => {
      cancelled = true;
    };
  }, [photoTarget]);

  const openActions = (clip: Clip) => {
    setActionClip(clip);
    actionsSheetRef.current?.present();
  };

  const openEdit = (clip: Clip) => {
    setEditMessage(null);
    setEditingClip(clip);
  };

  const handleSaveClip = async (clip: Clip) => {
    if (savingClipRef.current === clip.id) return;
    const inGallery = Boolean(clip.galleryUri);
    const hasFile = Boolean(clip.path);
    const isPhoto = clip.kind === "photo";
    if (inGallery || (!hasFile && isPhoto)) return;
    savingClipRef.current = clip.id;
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
      // Keep the clip as it is: the range is still stored.
      toast("Could not save to your device", "error");
    } finally {
      savingClipRef.current = null;
    }
  };

  const handleExportEdit = async (
    clip: Clip,
    startSeconds: number,
    endSeconds: number,
    note?: string,
  ) => {
    if (editExporting) return;
    setEditExporting(true);
    setEditMessage("Cutting the clip…");
    // Drop the old cut file from the lookup so the new range is cut from the
    // original source, not from the old clip file.
    const sourceEntry = reelEntryFromClip({
      ...clip,
      path: "",
      galleryUri: undefined,
      startSeconds,
      endSeconds,
      note,
    });
    try {
      const sourceUri = await resolveReelEntryUri(sourceEntry);
      try {
        const result = await exportClip({
          sourceUri,
          startSeconds,
          endSeconds,
          title: clip.title,
        });
        const oldPath = clip.path;
        updateClip(clip.id, { startSeconds, endSeconds, note });
        setClipPath(clip.id, result.path, result.galleryUri);
        // A same-name export replaces the file in place. When the path
        // changes, remove the old file unless another clip still uses it.
        if (
          oldPath &&
          oldPath !== result.path &&
          !useClipsStore.getState().clips.some((item) => item.path === oldPath)
        ) {
          deleteClipFile(oldPath);
        }
        setEditingClip(null);
        setEditMessage(null);
        toast(
          result.galleryUri
            ? "Clip saved to your gallery."
            : "Clip saved. Gallery save failed.",
          result.galleryUri ? "success" : "error",
        );
      } finally {
        stopReelStream(sourceEntry);
      }
    } catch (error) {
      console.error("Clip export failed:", error);
      setEditMessage(
        "The video could not be cut from the source. Press Keep moment to save the times and note.",
      );
    } finally {
      setEditExporting(false);
    }
  };

  const handleMakePhoto = (
    clip: Clip,
    startSeconds: number,
    endSeconds: number,
    note?: string,
  ) => {
    // A cut clip file starts at the original saved start; a moment without a
    // file is grabbed from its source at the edited start time.
    const cutLength = Math.max(0, clip.endSeconds - clip.startSeconds);
    const exportTime = clip.path
      ? Math.max(
          0,
          Math.min(
            startSeconds - clip.startSeconds,
            Math.max(0, cutLength - 0.05),
          ),
        )
      : startSeconds;
    setEditingClip(null);
    setEditMessage(null);
    setPhotoMessage(null);
    setPhotoTarget({
      clip: { ...clip, startSeconds, endSeconds, note },
      frameTime: startSeconds,
      exportTime,
      note,
    });
  };

  const handleSavePhoto = async (options: PhotoSubtitleOptions) => {
    if (!photoTarget || photoExporting) return;
    setPhotoExporting(true);
    setPhotoMessage("Saving the photo…");
    const { clip, frameTime, exportTime, note } = photoTarget;
    const entry = addClip({
      mediaId: clip.mediaId,
      mediaType: clip.mediaType,
      tmdbId: clip.tmdbId,
      title: clip.title,
      season: clip.season,
      episode: clip.episode,
      startSeconds: frameTime,
      endSeconds: frameTime,
      path: "",
      exported: true,
      kind: "photo",
      note,
      mode: clip.mode,
      magnet: clip.magnet,
      hash: clip.hash,
      downloadId: clip.downloadId,
      fileIndex: clip.fileIndex,
    });
    const resolvedEntry = reelEntryFromClip(clip);
    try {
      const sourceUri = await resolveReelEntryUri(resolvedEntry);
      try {
        const result = await exportPhoto({
          sourceUri,
          timeSeconds: exportTime,
          title: clip.title,
          options,
        });
        setClipPath(entry.id, result.path, result.galleryUri);
        setClipFrame(entry.id, `file://${result.path}`, frameTime);
        setPhotoTarget(null);
        setPhotoMessage(null);
        toast(
          result.galleryUri
            ? "Photo saved to your gallery."
            : "Photo saved. Gallery save failed.",
          result.galleryUri ? "success" : "error",
        );
      } finally {
        stopReelStream(resolvedEntry);
      }
    } catch (error) {
      console.error("Photo export failed:", error);
      removeClip(entry.id);
      setPhotoMessage("The photo could not be saved. Try again.");
    } finally {
      setPhotoExporting(false);
    }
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
                    onOpen={() => openReel(clip.id)}
                    onMore={() => openActions(clip)}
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

      <ClipActionsSheet
        ref={actionsSheetRef}
        clip={actionClip}
        categoryName={categoryName(actionClip?.categoryId)}
        onPlay={() => {
          if (actionClip) openReel(actionClip.id);
        }}
        onSave={() => {
          if (actionClip) void handleSaveClip(actionClip);
        }}
        onEdit={() => {
          if (actionClip) openEdit(actionClip);
        }}
        onShare={() => {
          if (actionClip) void shareClip(actionClip);
        }}
        onTag={() => {
          if (!actionClip) return;
          setCategoryTarget({
            id: actionClip.id,
            current: actionClip.categoryId,
          });
        }}
        onDelete={() => {
          if (!actionClip) return;
          setPendingDelete({ id: actionClip.id, label: actionClip.title });
        }}
        onClose={() => setActionClip(null)}
      />

      <ClipEditSheet
        clip={editingClip}
        exporting={editExporting}
        message={editMessage}
        onClose={() => {
          setEditingClip(null);
          setEditMessage(null);
        }}
        onPreview={(id) => {
          setEditingClip(null);
          setEditMessage(null);
          openReel(id);
        }}
        onExport={handleExportEdit}
        onMakePhoto={handleMakePhoto}
      />

      {photoTarget && (
        <PhotoSheet
          frameTime={photoTarget.frameTime}
          cues={photoCues}
          initialFontSize={subtitlePrefs.fontSize}
          initialColor={subtitlePrefs.color}
          initialPosition={subtitlePrefs.position}
          initialBackgroundOpacity={subtitlePrefs.backgroundOpacity}
          exporting={photoExporting}
          message={photoMessage}
          onClose={() => {
            if (photoExporting) return;
            setPhotoTarget(null);
            setPhotoMessage(null);
          }}
          onSave={handleSavePhoto}
        />
      )}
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
  onMore: () => void;
}> = ({ clip, categoryName, onOpen, onMore }) => {
  const info = useEpisodeInfo(
    clip.mediaType,
    clip.tmdbId,
    clip.season,
    clip.episode,
  );
  const label = episodeLabel(clip.season, clip.episode);
  const isPhoto = clip.kind === "photo";
  const inGallery = Boolean(clip.galleryUri);
  const hasFile = Boolean(clip.path);
  // A clip without a file is either a moment kept with its note, or a cut that
  // failed after the moment was already saved.
  const status = hasFile
    ? inGallery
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
        <View className="flex-row items-start justify-between gap-2">
          <View className="flex-1">
            <Text className="text-primary text-[13px] leading-[18px] font-semibold">
              {label ? `${label} · ` : ""}
              {isPhoto
                ? `${formatTime(clip.startSeconds)} · Photo`
                : `${formatTime(clip.startSeconds)} → ${formatTime(clip.endSeconds)}`}
            </Text>
          </View>
          <HelpTouchable
            help={HELP.clipMore}
            onPress={onMore}
            accessibilityLabel={`More actions for ${clip.title}`}
            className="size-8 items-center justify-center bg-muted rounded-xs"
          >
            <Icon
              as={EllipsisVertical}
              size={16}
              className="text-muted-foreground"
            />
          </HelpTouchable>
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

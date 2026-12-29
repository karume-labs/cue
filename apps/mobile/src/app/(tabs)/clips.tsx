import { useRef } from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ClipsActionSheet,
  type ClipsActionSheetHandle,
} from "@/features/clips/components/ClipsActionSheet";
import {
  ClipsAuxSheets,
  type ClipsAuxSheetsHandle,
} from "@/features/clips/components/ClipsAuxSheets";
import { ClipsEditSheets } from "@/features/clips/components/ClipsEditSheets";
import { ClipsGroupList } from "@/features/clips/components/ClipsGroupList";
import { ClipsListEmpty } from "@/features/clips/components/ClipsListEmpty";
import { ClipsToolbar } from "@/features/clips/components/ClipsToolbar";
import { useClipEditFlow } from "@/features/clips/use-clip-edit-flow";
import { useClipPhotoFlow } from "@/features/clips/use-clip-photo-flow";
import { useClipSave } from "@/features/clips/use-clip-save";
import { useClipsFilters } from "@/features/clips/use-clips-filters";
import { useCredit } from "@/features/credits/gate";
import { ScreenTip } from "@/features/onboarding/components/ScreenTip";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { router } from "@/lib/navigation";
import type { Clip } from "@/stores/clips-store";

// Clips tab: the moments the user kept, with their notes and categories, and
// the short videos cut out of them. Everything groups by media, so all of one
// show or film sits together, and each card shows a still from inside the
// marked range.
const ClipsScreen = () => {
  const subtitlePrefs = useAppStore((state) => state.settings.subtitlePrefs);
  // An empty Clips list is a rest moment: nothing is in progress.
  const credit = useCredit("clips_empty");
  const filters = useClipsFilters();
  const save = useClipSave();
  const edit = useClipEditFlow();
  const photo = useClipPhotoFlow();
  const actionSheetRef = useRef<ClipsActionSheetHandle>(null);
  const auxSheetsRef = useRef<ClipsAuxSheetsHandle>(null);

  // A tap plays the reel from that moment: full screen, one moment per page.
  // The reel carries the filters, so its pages are the cards on screen.
  const openReel = (id: string) => {
    router.push({
      pathname: "/reel",
      params: {
        start: id,
        q: filters.query.trim() || undefined,
        category: filters.filterCategory ?? undefined,
        liked: filters.likedOnly ? "1" : undefined,
        kind: filters.filterKind !== "all" ? filters.filterKind : undefined,
        origin:
          filters.filterOrigin !== "all" ? filters.filterOrigin : undefined,
      },
    });
  };

  const handleMakePhoto = (
    clip: Clip,
    startSeconds: number,
    endSeconds: number,
    note?: string,
  ) => {
    edit.closeEdit();
    photo.openPhoto(clip, startSeconds, endSeconds, note);
  };

  return (
    <View className="flex-1 bg-background">
      {/* style, not className: Uniwind does not style this component, and a
          list with flex:1 inside an auto-height box measured 0 and drew nothing. */}
      <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1 }}>
        <ClipsToolbar
          query={filters.query}
          onChangeQuery={filters.setQuery}
          filters={{
            likedOnly: filters.likedOnly,
            categoryId: filters.filterCategory,
            kind: filters.filterKind,
            origin: filters.filterOrigin,
          }}
          categories={filters.categories}
          onChangeFilters={filters.changeFilters}
        />

        {filters.groups.length === 0 && (
          <ClipsListEmpty
            query={filters.query}
            hasSearch={Boolean(filters.searchText)}
            likedOnly={filters.likedOnly}
            kind={filters.filterKind}
            origin={filters.filterOrigin}
            credit={credit}
          />
        )}

        <ClipsGroupList
          groups={filters.groups}
          categoryName={filters.categoryName}
          onOpen={openReel}
          onMore={(clip) => actionSheetRef.current?.openAction(clip)}
        />
        <ScreenTip tipId="clips" path="/clips" />
      </SafeAreaView>

      <ClipsActionSheet
        ref={actionSheetRef}
        categoryName={filters.categoryName}
        onPlay={(clip) => openReel(clip.id)}
        onSave={(clip) => void save.handleSaveClip(clip)}
        onEdit={edit.openEdit}
        onTag={(clip) =>
          auxSheetsRef.current?.openCategory({
            id: clip.id,
            current: clip.categoryId,
          })
        }
        onDelete={(clip) =>
          auxSheetsRef.current?.openDelete({ id: clip.id, label: clip.title })
        }
      />
      <ClipsAuxSheets
        ref={auxSheetsRef}
        onClearCategoryFilter={() => filters.setFilterCategory(null)}
      />

      <ClipsEditSheets
        edit={edit}
        photo={photo}
        initialFontSize={subtitlePrefs.fontSize}
        initialColor={subtitlePrefs.color}
        initialPosition={subtitlePrefs.position}
        initialBackgroundOpacity={subtitlePrefs.backgroundOpacity}
        onPreview={(id) => {
          edit.closeEdit();
          openReel(id);
        }}
        onMakePhoto={handleMakePhoto}
      />
    </View>
  );
};

export default ClipsScreen;

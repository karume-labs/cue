import { useRef } from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCredit } from "@/features/credits/gate";
import {
  MomentsActionSheet,
  type MomentsActionSheetHandle,
} from "@/features/moments/components/MomentsActionSheet";
import {
  MomentsAuxSheets,
  type MomentsAuxSheetsHandle,
} from "@/features/moments/components/MomentsAuxSheets";
import { MomentsEditSheets } from "@/features/moments/components/MomentsEditSheets";
import { MomentsGroupList } from "@/features/moments/components/MomentsGroupList";
import { MomentsListEmpty } from "@/features/moments/components/MomentsListEmpty";
import { MomentsToolbar } from "@/features/moments/components/MomentsToolbar";
import { openMomentReel } from "@/features/moments/open-moment-reel";
import { useMomentEditFlow } from "@/features/moments/use-moment-edit-flow";
import { useMomentPhotoFlow } from "@/features/moments/use-moment-photo-flow";
import { useMomentSave } from "@/features/moments/use-moment-save";
import { useMomentsFilters } from "@/features/moments/use-moments-filters";
import { ScreenTip } from "@/features/onboarding/components/ScreenTip";
import { CarouselBar } from "@/features/photo-carousel/CarouselBar";
import { useAppStore } from "@/features/shared/store/use-app-store";
import type { Moment } from "@/stores/moments-store";

// Moments tab: the moments the user kept, with their notes and categories, and
// the short videos cut out of them. Everything groups by media, so all of one
// show or film sits together, and each card shows a still from inside the
// marked range.
const MomentsScreen = () => {
  const subtitlePrefs = useAppStore((state) => state.settings.subtitlePrefs);
  // An empty Moments list is a rest moment: nothing is in progress.
  const credit = useCredit("moments_empty");
  const filters = useMomentsFilters();
  const save = useMomentSave();
  const edit = useMomentEditFlow();
  const photo = useMomentPhotoFlow();
  const actionSheetRef = useRef<MomentsActionSheetHandle>(null);
  const auxSheetsRef = useRef<MomentsAuxSheetsHandle>(null);

  const openReel = (id: string) => openMomentReel(id, filters);

  const handleMakePhoto = (
    moment: Moment,
    startSeconds: number,
    endSeconds: number,
    note?: string,
  ) => {
    edit.closeEdit();
    photo.openPhoto(moment, startSeconds, endSeconds, note);
  };

  return (
    <View className="flex-1 bg-background">
      {/* style, not className: Uniwind does not style this component, and a
          list with flex:1 inside an auto-height box measured 0 and drew nothing. */}
      <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1 }}>
        <MomentsToolbar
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

        <View className="px-4 pb-2">
          <CarouselBar />
        </View>

        {filters.groups.length === 0 && (
          <MomentsListEmpty
            query={filters.query}
            hasSearch={Boolean(filters.searchText)}
            likedOnly={filters.likedOnly}
            kind={filters.filterKind}
            origin={filters.filterOrigin}
            credit={credit}
            onShowAll={() =>
              filters.changeFilters({
                likedOnly: false,
                categoryId: null,
                kind: "all",
                origin: "all",
              })
            }
          />
        )}

        <MomentsGroupList
          groups={filters.groups}
          categoryName={filters.categoryName}
          onOpen={openReel}
          onMore={(moment) => actionSheetRef.current?.openAction(moment)}
        />
        <ScreenTip tipId="moments" path="/moments" />
      </SafeAreaView>

      <MomentsActionSheet
        ref={actionSheetRef}
        categoryName={filters.categoryName}
        onPlay={(moment) => openReel(moment.id)}
        onSave={(moment) => void save.handleSaveMoment(moment)}
        onEdit={edit.openEdit}
        onTag={(moment) =>
          auxSheetsRef.current?.openCategory({
            id: moment.id,
            current: moment.categoryId,
          })
        }
        onDelete={(moment) =>
          auxSheetsRef.current?.openDelete({
            id: moment.id,
            label: moment.title,
          })
        }
      />
      <MomentsAuxSheets
        ref={auxSheetsRef}
        onClearCategoryFilter={() => filters.setFilterCategory(null)}
      />

      <MomentsEditSheets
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

export default MomentsScreen;

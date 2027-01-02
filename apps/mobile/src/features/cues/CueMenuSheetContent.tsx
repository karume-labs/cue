import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { Check, Film, Undo2 } from "lucide-react-native";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import {
  SheetActionGroup,
  type SheetActionRowItem,
} from "@/components/ui/SheetActionGroup";
import { SheetActionHeader } from "@/components/ui/SheetActionHeader";
import { SheetPrimaryAction } from "@/components/ui/SheetPrimaryAction";
import { CueMenuSheetContentPart2 } from "@/features/cues/CueMenuSheetContentPart2";
import type { useCueMenuSheetState } from "@/features/cues/CueMenuSheetState";
import { setOverlayOpen } from "@/lib/overlay-gate";

interface CueMenuSheetContentProps {
  state: ReturnType<typeof useCueMenuSheetState>;
}

export const CueMenuSheetContent = ({ state }: CueMenuSheetContentProps) => {
  const {
    close,
    colors,
    isPresented,
    overlayId,
    renderBackdrop,
    sheetBottom,
    sheetRef,
    snapPoints,
    target,
    unhideCue,
  } = state;
  const hiddenActions: SheetActionRowItem[] = [
    { key: "done", label: "Done", icon: Check, onPress: close },
  ];
  const imageUri = target
    ? target.movie.medium_cover_image || target.movie.large_cover_image
    : undefined;
  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      enablePanDownToClose
      onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
      // A drag down closes the sheet. A programmatic dismiss lands here too.
      onDismiss={() => {
        isPresented.current = false;
        close();
      }}
    >
      <BottomSheetScrollView
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 8,
          paddingBottom: sheetBottom + 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        {target ? (
          <>
            <SheetActionHeader
              title={target.hidden ? "Hidden" : target.title}
              meta={
                target.hidden
                  ? `${target.title} will not be shown as a Cue.`
                  : target.isCue
                    ? "This title is a Cue."
                    : "Like this title to add it to Liked Shows."
              }
              imageUri={imageUri || undefined}
              icon={Film}
            />
            <View className="mt-5 gap-2.5">
              {target.hidden ? (
                <>
                  <SheetPrimaryAction
                    label="Undo"
                    icon={Undo2}
                    onPress={() => {
                      unhideCue(target.key);
                      close();
                    }}
                  />
                  <SheetActionGroup actions={hiddenActions} />
                </>
              ) : (
                <CueMenuSheetContentPart2 state={state} />
              )}
            </View>
          </>
        ) : null}
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
};

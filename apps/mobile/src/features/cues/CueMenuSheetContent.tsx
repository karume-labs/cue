import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { Undo2 } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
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
    primaryRowClass,
    renderBackdrop,
    rowClass,
    sheetBottom,
    sheetRef,
    snapPoints,
    target,
    unhideCue,
  } = state;
  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
      enablePanDownToClose
      onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
      // A drag down closes the sheet. A programmatic dismiss lands here too.
      onDismiss={() => {
        isPresented.current = false;
        close();
      }}
    >
      <View style={{ flex: 1, paddingBottom: sheetBottom }}>
        {target ? (
          <>
            <BottomSheetScrollView
              contentContainerStyle={{
                paddingHorizontal: 24,
                paddingTop: 8,
                paddingBottom: 16,
              }}
              showsVerticalScrollIndicator={false}
            >
              <View>
                {target.hidden ? (
                  <>
                    <Text className="text-[22px] leading-[28px] font-bold text-foreground mb-1">
                      Hidden
                    </Text>
                    <Text
                      className="text-muted-foreground text-[13px] leading-[18px]"
                      numberOfLines={2}
                    >
                      {target.title} will not be shown as a Cue.
                    </Text>
                  </>
                ) : (
                  <>
                    <Text
                      className="text-[22px] leading-[28px] font-bold text-foreground mb-1"
                      numberOfLines={2}
                    >
                      {target.title}
                    </Text>
                    <Text className="text-muted-foreground text-[13px] leading-[18px]">
                      {target.isCue
                        ? "This title is a Cue."
                        : "Like this title to add it to Liked Shows."}
                    </Text>
                  </>
                )}
              </View>
            </BottomSheetScrollView>

            <View className="gap-2 px-6 pt-3">
              {target.hidden ? (
                <>
                  <TouchableOpacity
                    onPress={() => {
                      unhideCue(target.key);
                      close();
                    }}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel="Undo"
                    className={primaryRowClass}
                  >
                    <Text className="text-primary-foreground text-[15px] leading-[22px] font-bold">
                      Undo
                    </Text>
                    <Icon
                      as={Undo2}
                      size={18}
                      className="text-primary-foreground"
                    />
                  </TouchableOpacity>
                  <View className="h-px bg-border/50 my-1" />
                  <TouchableOpacity
                    onPress={close}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Done"
                    className={rowClass}
                  >
                    <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
                      Done
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <CueMenuSheetContentPart2 state={state} />
              )}
            </View>
          </>
        ) : null}
      </View>
    </BottomSheetModal>
  );
};

import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { EyeOff, Undo2 } from "lucide-react-native";
import { useCallback, useEffect, useId, useMemo, useRef } from "react";
import { TouchableOpacity } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { setOverlayOpen } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
import { useThemeColors } from "@/lib/useThemeColors";
import { useCueMenuStore } from "./cueMenuStore";

// The Cue long-press menu, in the app's own sheet instead of a system alert.
// The sheet shows the title, then "Not interested" hides the Cue and the same
// sheet offers Undo. Mounted once in the root layout.
export const CueMenuSheet = () => {
  const colors = useThemeColors();
  // The last row clears the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const overlayId = useId();
  const sheetRef = useRef<BottomSheetModal>(null);
  const target = useCueMenuStore((state) => state.target);
  const markHidden = useCueMenuStore((state) => state.markHidden);
  const close = useCueMenuStore((state) => state.close);
  const hideCue = useAppStore((state) => state.hideCue);
  const unhideCue = useAppStore((state) => state.unhideCue);
  const snapPoints = useMemo(() => ["44%"], []);
  const isOpen = target !== null;

  // A sheet that is open when its screen goes away must not leave a mark.
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

  // The sheet library locks a modal that is dismissed before it was presented:
  // its status then stays "dismissing", and every later present() draws
  // nothing. So dismiss() runs only while the sheet is really open, and a
  // finished dismiss clears the mark first.
  const isPresented = useRef(false);
  useEffect(() => {
    if (isOpen && !isPresented.current) {
      isPresented.current = true;
      sheetRef.current?.present();
    } else if (!isOpen && isPresented.current) {
      isPresented.current = false;
      sheetRef.current?.dismiss();
    }
  }, [isOpen]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
      />
    ),
    [],
  );

  const rowClass =
    "h-12 flex-row items-center gap-3 rounded-md border border-border/60 bg-muted/40 px-4 mb-2";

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
      <BottomSheetView
        style={{
          paddingHorizontal: 24,
          paddingTop: 8,
          paddingBottom: sheetBottom,
        }}
      >
        {target ? (
          target.hidden ? (
            <>
              <Text className="text-[22px] leading-[28px] font-bold text-foreground mb-1">
                Hidden
              </Text>
              <Text
                className="text-muted-foreground text-[13px] leading-[18px] mb-6"
                numberOfLines={2}
              >
                {target.title} will not be shown as a Cue.
              </Text>
              <TouchableOpacity
                onPress={() => {
                  unhideCue(target.key);
                  console.info(`[cues] unhidden ${target.key}`);
                  close();
                }}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Undo"
                className={rowClass}
              >
                <Icon as={Undo2} size={18} className="text-foreground" />
                <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
                  Undo
                </Text>
              </TouchableOpacity>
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
            <>
              <Text
                className="text-[22px] leading-[28px] font-bold text-foreground mb-1"
                numberOfLines={2}
              >
                {target.title}
              </Text>
              <Text className="text-muted-foreground text-[13px] leading-[18px] mb-6">
                This title is a Cue.
              </Text>
              <TouchableOpacity
                onPress={() => {
                  hideCue(target.key);
                  console.info(`[cues] hidden ${target.key}`);
                  markHidden();
                }}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Not interested"
                className={rowClass}
              >
                <Icon as={EyeOff} size={18} className="text-foreground" />
                <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
                  Not interested
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={close}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                className={rowClass}
              >
                <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
                  Cancel
                </Text>
              </TouchableOpacity>
            </>
          )
        ) : null}
      </BottomSheetView>
    </BottomSheetModal>
  );
};

export default CueMenuSheet;

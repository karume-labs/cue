import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { AlertTriangle, Check, X } from "lucide-react-native";
import { useCallback, useEffect, useRef } from "react";
import { TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import {
  keepPlayerBoost,
  revertPlayerBoost,
  usePlayerBoostStore,
} from "@/features/player/lib/player-boost";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";

// Shown once when a swipe first goes past 100%. It stays until the user keeps
// the boost or turns it off, like the mark-earlier-episodes prompt.
export const PlayerBoostWarningSheet = () => {
  const visible = usePlayerBoostStore((state) => state.warningVisible);
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const sheetRef = useRef<BottomSheetModal>(null);
  const isPresented = useRef(false);

  useEffect(() => {
    if (visible && !isPresented.current) {
      isPresented.current = true;
      sheetRef.current?.present();
    } else if (!visible && isPresented.current) {
      isPresented.current = false;
      sheetRef.current?.dismiss();
    }
  }, [visible]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="none"
      />
    ),
    [],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      enableDynamicSizing
      enablePanDownToClose={false}
      dismissOnBack={false}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
      onDismiss={() => {
        isPresented.current = false;
      }}
    >
      <BottomSheetView
        style={{ paddingBottom: sheetBottom + 16 }}
        className="gap-4 px-6 pt-2"
      >
        <View className="gap-1">
          <View className="flex-row items-center gap-2">
            <Icon as={AlertTriangle} size={20} className="text-primary" />
            <Text className="text-[20px] leading-[26px] font-bold text-foreground">
              Boosted levels
            </Text>
          </View>
          <Text className="text-[14px] leading-[20px] text-muted-foreground">
            Volume or brightness is above 100%. High boosted levels can harm
            your device and may damage it. Keep boost only if you accept this
            risk.
          </Text>
        </View>
        <View className="gap-2">
          <TouchableOpacity
            onPress={keepPlayerBoost}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Keep boosted levels"
            className="min-h-12 flex-row items-center justify-center gap-2 rounded-md bg-primary px-4"
          >
            <Text className="text-primary-foreground text-[15px] leading-[22px] font-bold">
              Keep boost
            </Text>
            <Icon as={Check} size={18} className="text-primary-foreground" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={revertPlayerBoost}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Turn boost off and go back to 100 percent"
            className="min-h-9 flex-row items-center justify-center gap-1.5 rounded-md border border-border/60 bg-muted/40 px-3"
          >
            <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
              Turn boost off
            </Text>
            <Icon as={X} size={15} className="text-foreground" />
          </TouchableOpacity>
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  );
};

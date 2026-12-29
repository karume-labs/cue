import { BottomSheetView } from "@gorhom/bottom-sheet";
import { Sparkles } from "lucide-react-native";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { AdvancedSearchSettingsContentPart2 } from "@/features/advanced-search/components/AdvancedSearchSettingsContentPart2";
import { AdvancedSearchSettingsContentPart3 } from "@/features/advanced-search/components/AdvancedSearchSettingsContentPart3";
import type { useAdvancedSearchSettingsState } from "@/features/advanced-search/components/AdvancedSearchSettingsState";
import { SettingsRow } from "@/features/settings/components/SettingsRow";

interface AdvancedSearchSettingsContentProps {
  state: ReturnType<typeof useAdvancedSearchSettingsState>;
}

export const AdvancedSearchSettingsContent = ({
  state,
}: AdvancedSearchSettingsContentProps) => {
  const {
    colors,
    handleDismiss,
    openSheet,
    renderBackdrop,
    rowSubtitle,
    setSheet,
    sheet,
    sheetBottom,
    sheetRef,
  } = state;
  return (
    <View>
      <SettingsRow
        icon={Sparkles}
        title="Advanced search"
        subtitle={rowSubtitle}
        expanded={sheet !== null}
        onPress={openSheet}
        accessibilityLabel={`Advanced search, ${rowSubtitle}`}
        bordered
      />

      <BottomSheetModal
        ref={sheetRef}
        enableDynamicSizing
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.popover }}
        handleIndicatorStyle={{ backgroundColor: colors.border }}
        enablePanDownToClose
        onDismiss={() => {
          handleDismiss();
          setSheet(null);
        }}
      >
        <BottomSheetView
          style={{
            paddingHorizontal: 24,
            paddingTop: 8,
            paddingBottom: sheetBottom,
          }}
        >
          <AdvancedSearchSettingsContentPart3 state={state} />

          <AdvancedSearchSettingsContentPart2 state={state} />
        </BottomSheetView>
      </BottomSheetModal>
    </View>
  );
};

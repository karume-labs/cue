import { KeyRound } from "lucide-react-native";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { SettingsRow } from "@/features/settings/components/SettingsRow";
import { TmdbKeySettingsContentPart2 } from "@/features/settings/components/TmdbKeySettingsContentPart2";
import type { useTmdbKeySettingsState } from "@/features/settings/components/TmdbKeySettingsState";

interface TmdbKeySettingsContentProps {
  state: ReturnType<typeof useTmdbKeySettingsState>;
}

export const TmdbKeySettingsContent = ({
  state,
}: TmdbKeySettingsContentProps) => {
  const {
    colors,
    hasKey,
    openSheet,
    renderBackdrop,
    saved,
    setError,
    setSheetOpen,
    setStatus,
    setValue,
    sheetOpen,
    sheetRef,
    snapPoints,
  } = state;
  return (
    <View>
      <SettingsRow
        icon={KeyRound}
        title="TMDB API Key"
        subtitle={`${hasKey ? "Key saved on this device" : "No key saved"}${saved ? " · Key updated" : ""}`}
        expanded={sheetOpen}
        onPress={openSheet}
        accessibilityLabel="Change the TMDB API key"
      />

      <BottomSheetModal
        ref={sheetRef}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.popover }}
        handleIndicatorStyle={{ backgroundColor: colors.border }}
        keyboardBehavior="interactive"
        android_keyboardInputMode="adjustResize"
        enablePanDownToClose
        onChange={(index) => setSheetOpen(index >= 0)}
        onDismiss={() => {
          setSheetOpen(false);
          setValue("");
          setError(null);
          // A check that was still running when the sheet closed must not
          // leave the next open on "Checking key…".
          setStatus("idle");
        }}
      >
        <TmdbKeySettingsContentPart2 state={state} />
      </BottomSheetModal>
    </View>
  );
};

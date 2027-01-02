import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { RefreshCw } from "lucide-react-native";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { UpdateGateContentDetails } from "@/features/updates/UpdateGateContentDetails";
import { UpdateGateContentPart2 } from "@/features/updates/UpdateGateContentPart2";
import type { useUpdateGateState } from "@/features/updates/UpdateGateState";
import { UpdateReleaseList } from "@/features/updates/UpdateReleaseList";

interface UpdateGateContentProps {
  state: ReturnType<typeof useUpdateGateState>;
}

export const UpdateGateContent = ({ state }: UpdateGateContentProps) => {
  const {
    blocked,
    body,
    close,
    colors,
    current,
    isPresented,
    latestVersionCode,
    phase,
    releases,
    renderBackdrop,
    required,
    selectRelease,
    selectedVersionCode,
    sheetBottom,
    sheetRef,
    snapPoints,
    title,
  } = state;
  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      enablePanDownToClose={!required}
      dismissOnBack={!required}
      // A drag down or back closes the sheet, unless the update is required.
      // A programmatic dismiss lands here too, and close() then does nothing.
      onDismiss={() => {
        isPresented.current = false;
        if (!required && !blocked) close();
      }}
    >
      <View style={{ flex: 1 }}>
        <BottomSheetScrollView
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingBottom: 24,
          }}
        >
          <View className="mb-3 flex-row items-center gap-3">
            <View className="size-10 items-center justify-center rounded-md bg-primary/15">
              <Icon as={RefreshCw} className="text-primary" size={20} />
            </View>
            <Text className="flex-1 text-[20px] leading-[26px] font-bold text-foreground">
              {title}
            </Text>
          </View>

          {body ? (
            <Text className="mb-3 text-[14px] leading-[20px] text-muted-foreground">
              {body}
            </Text>
          ) : null}

          <UpdateGateContentDetails state={state} />

          {phase === "checking" ? (
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              This takes a second.
            </Text>
          ) : null}

          {!required && releases.length > 0 && phase !== "downloading" ? (
            <View className="mt-5" testID="update-release-list">
              <Text className="mb-1 text-[13px] leading-[18px] font-semibold uppercase tracking-wider text-muted-foreground">
                Choose a release
              </Text>
              <Text className="mb-3 text-[13px] leading-[18px] text-muted-foreground">
                {phase === "idle"
                  ? "Select any build to download and install."
                  : "Tap another build to switch."}
              </Text>
              <UpdateReleaseList
                releases={releases}
                currentVersionCode={current.versionCode}
                latestVersionCode={latestVersionCode}
                selectedVersionCode={selectedVersionCode}
                disabled={phase === "checking"}
                onSelect={selectRelease}
              />
            </View>
          ) : null}
        </BottomSheetScrollView>
        <View
          style={{ paddingBottom: sheetBottom }}
          className="border-t border-border/40 px-6 pt-3"
        >
          <UpdateGateContentPart2 state={state} />
        </View>
      </View>
    </BottomSheetModal>
  );
};

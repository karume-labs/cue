import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { RefreshCw } from "lucide-react-native";
import { View } from "react-native";
import { MediaProgress } from "@/components/core/MediaProgress";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { UpdateGateContentPart2 } from "@/features/updates/UpdateGateContentPart2";
import type { useUpdateGateState } from "@/features/updates/UpdateGateState";

interface UpdateGateContentProps {
  state: ReturnType<typeof useUpdateGateState>;
}

export const UpdateGateContent = ({ state }: UpdateGateContentProps) => {
  const {
    blocked,
    body,
    close,
    colors,
    error,
    isPresented,
    manifest,
    permissionNeeded,
    phase,
    progress,
    remoteSize,
    renderBackdrop,
    required,
    sheetBottom,
    sheetRef,
    sizeLine,
    snapPoints,
    speed,
    title,
  } = state;
  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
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
            paddingBottom: 16,
          }}
        >
          <View>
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

            {phase !== "idle" && phase !== "checking" && phase !== "error" ? (
              <View className="gap-3">
                {manifest?.notes?.length ? (
                  <View className="gap-1">
                    {manifest.notes.map((note) => (
                      <Text
                        key={note}
                        className="text-[14px] leading-[20px] text-muted-foreground"
                      >
                        • {note}
                      </Text>
                    ))}
                  </View>
                ) : null}
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  {sizeLine}
                </Text>
                {phase === "downloading" ? (
                  <MediaProgress
                    progress={progress}
                    state="downloading"
                    speed={speed}
                    totalBytes={remoteSize}
                    note="Keeps going if you close this sheet"
                  />
                ) : null}
                {error ? (
                  <Text className="text-[14px] leading-[20px] text-destructive">
                    {error}
                  </Text>
                ) : null}
                {permissionNeeded ? (
                  <View className="rounded-md bg-muted/50 p-3">
                    <Text className="text-[14px] leading-[20px] text-foreground">
                      App installs are off. Turn them on in Settings or in
                      onboarding, then tap Install again.
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            {phase === "checking" ? (
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                This takes a second.
              </Text>
            ) : null}
          </View>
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

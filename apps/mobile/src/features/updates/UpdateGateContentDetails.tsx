import { TouchableOpacity, View } from "react-native";
import { MediaProgress } from "@/components/core/MediaProgress";
import { Text } from "@/components/ui/Text";
import type { useUpdateGateState } from "@/features/updates/UpdateGateState";
import { openInstallAppsPage } from "@/lib/system-settings";

interface UpdateGateContentDetailsProps {
  state: ReturnType<typeof useUpdateGateState>;
}

export const UpdateGateContentDetails = ({
  state,
}: UpdateGateContentDetailsProps) => {
  const {
    error,
    manifest,
    olderNote,
    permissionNeeded,
    phase,
    progress,
    remoteSize,
    sizeLine,
    speed,
  } = state;
  if (phase !== "available" && phase !== "downloading" && phase !== "ready") {
    return null;
  }
  return (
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
      {olderNote ? (
        <View className="rounded-md border border-border/60 bg-muted/50 p-3">
          <Text className="text-[13px] leading-[18px] text-muted-foreground">
            {olderNote}
          </Text>
        </View>
      ) : null}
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
            App installs are off. Turn them on in Settings or in onboarding,
            then tap Install again.
          </Text>
          <TouchableOpacity
            onPress={openInstallAppsPage}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Open settings to allow app installs"
            className="mt-3 min-h-10 items-center justify-center rounded-md bg-primary px-4"
          >
            <Text className="text-[13px] leading-[18px] font-bold text-primary-foreground">
              Open Settings
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
};

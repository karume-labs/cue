import { Download, RefreshCw, ShieldAlert } from "lucide-react-native";
import { View } from "react-native";
import { MediaProgress } from "@/components/core/MediaProgress";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { useForceUpdateGateState } from "@/features/updates/ForceUpdateGateState";

interface ForceUpdateGateContentPart2Props {
  state: ReturnType<typeof useForceUpdateGateState>;
}

export const ForceUpdateGateContentPart2 = ({
  state,
}: ForceUpdateGateContentPart2Props) => {
  const {
    behindText,
    current,
    error,
    forced,
    manifest,
    phase,
    progress,
    remoteSize,
    sizeLine,
    skippable,
    speed,
  } = state;
  return (
    <>
      <View className="mb-6 flex-row items-center gap-3">
        <View className="size-12 items-center justify-center rounded-md bg-primary/15">
          <Icon
            as={forced ? ShieldAlert : Download}
            size={24}
            className="text-primary"
          />
        </View>
        <View className="flex-1">
          <Text className="text-[24px] leading-[30px] font-bold text-foreground">
            {forced ? "Update required" : "Update available"}
          </Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground">
            {forced
              ? "Cue must be updated before you can use it."
              : `Cue ${manifest?.version ?? ""} is ready to install.`}
          </Text>
        </View>
      </View>

      <Text className="mb-3 text-[15px] leading-[22px] text-foreground">
        {manifest
          ? forced
            ? `You are on build ${current.versionCode}. It is ${behindText} the newest build (${manifest.versionCode}).`
            : `You are on build ${current.versionCode}. Build ${manifest.versionCode} is available.`
          : "This version of Cue is too old to use. Connect to the internet and update to continue."}
      </Text>
      <Text className="mb-6 text-[14px] leading-[20px] text-muted-foreground">
        {forced
          ? "Cue requires the latest build when a build is more than 10 updates behind. Your library, downloads, watch history, and settings stay safe; after the update, Cue opens with everything in place."
          : "Your library, downloads, watch history, and settings stay safe. Skip this update to continue on the current build."}
      </Text>

      {phase === "checking" ? (
        <View className="flex-row items-center gap-2 mb-4">
          <Icon as={RefreshCw} size={16} className="text-primary" />
          <Text className="text-[14px] leading-[20px] text-muted-foreground">
            Checking for the newest update…
          </Text>
        </View>
      ) : null}

      {manifest && phase !== "idle" && phase !== "checking" ? (
        <View className="gap-3 mb-6">
          {manifest.notes?.length ? (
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
          {sizeLine ? (
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              {sizeLine}
            </Text>
          ) : null}
        </View>
      ) : null}

      {phase === "downloading" ? (
        <MediaProgress
          className="mb-3"
          progress={progress}
          state="downloading"
          speed={speed}
          totalBytes={remoteSize}
          note={
            skippable
              ? "Skipping stops the download"
              : "Keep Cue open until the download finishes"
          }
        />
      ) : null}
      {error ? (
        <Text className="mb-4 text-[14px] leading-[20px] text-destructive">
          {error}
        </Text>
      ) : null}
    </>
  );
};

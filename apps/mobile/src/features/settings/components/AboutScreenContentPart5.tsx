import { RefreshCw } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { MediaProgress } from "@/components/core/MediaProgress";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { useAboutScreenState } from "@/features/settings/components/use-about-screen-state";
import {
  cancelDownload,
  checkForUpdates,
  sizeLabel,
} from "@/features/updates/service";

interface AboutScreenContentPart5Props {
  state: ReturnType<typeof useAboutScreenState>;
}

export const AboutScreenContentPart5 = ({
  state,
}: AboutScreenContentPart5Props) => {
  const {
    checking,
    manifest,
    phase,
    progress,
    remoteSize,
    setChecking,
    speed,
    updateError,
    version,
    versionCode,
  } = state;
  return (
    <>
      <TouchableOpacity
        testID="about-check-updates"
        accessibilityRole="button"
        accessibilityLabel="Check for updates and choose a release"
        onPress={async () => {
          if (checking || phase === "downloading") return;
          setChecking(true);
          await checkForUpdates(true);
          setChecking(false);
        }}
        activeOpacity={phase === "available" || phase === "ready" ? 1 : 0.7}
        className="flex-row items-center justify-between p-5"
      >
        <View className="flex-1 pr-3">
          <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
            {phase === "available" && manifest
              ? `Version ${manifest.version} is ready`
              : phase === "downloading"
                ? "Downloading update"
                : phase === "ready"
                  ? "Update downloaded"
                  : "Check for updates"}
          </Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground">
            {checking || phase === "checking"
              ? "Asking the update server…"
              : phase === "available"
                ? `${sizeLabel(remoteSize)} · tap to download`
                : phase === "downloading"
                  ? "Tap Cancel to stop the download"
                  : phase === "ready"
                    ? "Tap to install it"
                    : phase === "error"
                      ? (updateError ?? "The server did not answer.")
                      : `You are on ${version} (${versionCode}). Tap to see releases.`}
          </Text>
        </View>
        <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
          <Icon as={RefreshCw} className="text-primary" size={20} />
        </View>
      </TouchableOpacity>

      {phase === "downloading" && (
        <View className="px-5 pb-4">
          <MediaProgress
            className="mb-3"
            progress={progress}
            state="downloading"
            speed={speed}
            totalBytes={remoteSize}
          />
          <TouchableOpacity
            onPress={cancelDownload}
            className="self-start pt-3"
            accessibilityRole="button"
            accessibilityLabel="Cancel the update download"
          >
            <Text className="text-[13px] leading-[18px] font-semibold text-primary/70">
              Cancel download
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {phase === "available" && manifest?.notes?.length ? (
        <View className="px-5 pb-4 gap-1">
          {manifest.notes.map((note) => (
            <Text
              key={note}
              className="text-[13px] leading-[18px] text-muted-foreground"
            >
              • {note}
            </Text>
          ))}
        </View>
      ) : null}
    </>
  );
};

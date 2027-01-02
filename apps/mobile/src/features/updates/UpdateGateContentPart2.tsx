import { Download } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { Text } from "@/components/ui/Text";
import {
  cancelDownload,
  checkForUpdates,
  installUpdate,
  startDownload,
} from "@/features/updates/service";
import { skipVersion } from "@/features/updates/store";
import type { useUpdateGateState } from "@/features/updates/UpdateGateState";

interface UpdateGateContentPart2Props {
  state: ReturnType<typeof useUpdateGateState>;
}

export const UpdateGateContentPart2 = ({
  state,
}: UpdateGateContentPart2Props) => {
  const {
    buttonClass,
    close,
    error,
    filledClass,
    filledLabelClass,
    labelClass,
    later,
    manifest,
    outlineClass,
    phase,
    required,
    setPermissionNeeded,
  } = state;
  return (
    <>
      <View className="flex-row items-center gap-3">
        {phase === "downloading" ? (
          <TouchableOpacity
            testID="update-cancel-button"
            onPress={cancelDownload}
            className={`${buttonClass} flex-1 border border-primary/20 bg-primary/20`}
          >
            <Text className="text-[15px] leading-[22px] font-semibold text-primary">
              Cancel
            </Text>
          </TouchableOpacity>
        ) : null}

        {phase === "checking" ? (
          <TouchableOpacity
            testID="update-close-button"
            onPress={close}
            className={`${outlineClass} flex-1`}
          >
            <Text className={labelClass}>Close</Text>
          </TouchableOpacity>
        ) : null}

        {!required && (phase === "available" || phase === "ready") ? (
          <TouchableOpacity
            testID="update-later-button"
            onPress={later}
            className={`${outlineClass} flex-1`}
          >
            <Text className={labelClass}>Later</Text>
          </TouchableOpacity>
        ) : null}

        {phase === "available" || (phase === "ready" && error) ? (
          <TouchableOpacity
            testID="update-download-button"
            onPress={() => void startDownload()}
            className={`${filledClass} flex-[1.5] flex-row gap-2`}
          >
            <Icon as={Download} size={16} className="text-primary-foreground" />
            <Text className={filledLabelClass}>Download</Text>
          </TouchableOpacity>
        ) : null}

        {phase === "ready" && !error ? (
          <TouchableOpacity
            testID="update-install-button"
            onPress={() => void installUpdate(() => setPermissionNeeded(true))}
            className={`${filledClass} flex-[1.5]`}
          >
            <Text className={filledLabelClass}>Install</Text>
          </TouchableOpacity>
        ) : null}

        {phase === "error" ? (
          <TouchableOpacity
            testID="update-retry-button"
            onPress={() => void checkForUpdates(true)}
            className={`${filledClass} flex-[1.5]`}
          >
            <Text className={filledLabelClass}>Try again</Text>
          </TouchableOpacity>
        ) : null}

        {phase === "idle" ? (
          <TouchableOpacity
            testID="update-close-button"
            onPress={close}
            className={`${filledClass} flex-[1.5]`}
          >
            <Text className={filledLabelClass}>Close</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {!required && (phase === "downloading" || phase === "error") ? (
        <SheetCloseButton className="mt-3" onPress={close} />
      ) : null}

      {!required && manifest && (phase === "available" || phase === "ready") ? (
        <TouchableOpacity
          testID="update-skip-button"
          onPress={() => {
            skipVersion(manifest.versionCode);
            close();
          }}
          className="mt-2 self-center py-1"
        >
          <Text className="text-[13px] leading-[18px] text-muted-foreground underline">
            Skip this version
          </Text>
        </TouchableOpacity>
      ) : null}
    </>
  );
};
